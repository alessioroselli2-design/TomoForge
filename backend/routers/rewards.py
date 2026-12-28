"""A Master can offer an independent reward copy to a player by a signed link."""
import copy
import hashlib
import json
from typing import Literal
from reference_library import reference_is_trusted, reference_to_card_payload
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field

from core.auth import get_current_user
from core.config import utc_now
from core.db import get_db, SupabaseDatabase
from schemas.cards import Card
from schemas.users import User
from services.reward_tokens import (
    KINDS, MAX_TOKEN, MAX_REWARDS, SHARED_ART_PREFIX, make_invitation, make_bundle_invitation, read_invitation,
    make_shared_artwork, read_shared_artwork, receipt_id,
    MYSTERY_ATTRIBUTE, is_sealed_mystery, make_mystery_links, read_mystery_claim,
    read_mystery_release, mystery_receipt_id,
)

router = APIRouter()
# Deliberately copy card-facing equipment fields, not private library links,
# imported-source snapshots, owner identifiers, player state or history.
REWARD_FIELDS = {
    "danno", "tipo_danno", "proprieta", "gittata", "peso", "costo", "categoria",
    "classe_armatura", "forza_minima", "svantaggio_furtivita", "rarita", "sintonia",
    "effetto", "descrizione", "utilizzi", "cariche", "recupero", "attivazione",
    "bonus", "prerequisito", "durata", "azione", "benefici",
}
PUBLIC_FIELDS = (
    "id", "type", "custom_type", "name", "description", "story", "language",
    "attributes", "artwork_path", "frame", "appearance", "back",
)


class RewardSelection(BaseModel):
    kind: Literal["card", "library"]
    id: str = Field(min_length=1, max_length=160)


class RewardOffer(BaseModel):
    card_id: str | None = Field(default=None, min_length=1, max_length=160)
    items: list[RewardSelection] = Field(default_factory=list, max_length=MAX_REWARDS)


class RewardCode(BaseModel):
    token: str = Field(min_length=1, max_length=MAX_TOKEN)


def reward_view(card: dict) -> dict:
    return {key: copy.deepcopy(card[key]) for key in PUBLIC_FIELDS if key in card}


async def source_artwork(source: dict, db) -> str | None:
    path = source.get("artwork_path")
    if not isinstance(path, str) or not path:
        return None
    shared = path.startswith(SHARED_ART_PREFIX)
    if shared:
        try:
            path = read_shared_artwork(path, user_id=source["user_id"])
        except HTTPException:
            return None
    if len(path) > 500:
        return None
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record or (not shared and record["user_id"] != source["user_id"]):
        return None
    if not str(record.get("content_type", "")).startswith("image/"):
        return None
    return path


async def prepare_reward(source: dict, user_id: str, id_: str, db) -> Card:
    if source.get("type") not in KINDS:
        raise HTTPException(422, "Si possono consegnare soltanto armi, armature e oggetti")
    original = await source_artwork(source, db)
    return Card(
        id=id_, user_id=user_id, type=source["type"],
        name=source.get("name", ""), description=source.get("description", ""),
        story=source.get("story", ""), language=source.get("language", "it"),
        attributes={k: copy.deepcopy(v) for k, v in (source.get("attributes") or {}).items() if k in REWARD_FIELDS},
        artwork_path=make_shared_artwork(original, user_id) if original else None,
        frame=source.get("frame") or "gold",
        appearance=source.get("appearance") or {}, back=source.get("back") or {},
    )


LIBRARY_TYPES = {"weapon", "armor", "shield", "magic_item"}


async def library_source(id_, issuer, db):
    # The signed issuer scopes all reference reads; never look up another
    # owner's private library using an unverified caller-provided identity.
    record = await db.private_reference_records.find_one({"id": id_, "user_id": issuer})
    if not record or record.get("reference_type") not in LIBRARY_TYPES:
        raise HTTPException(404, "Riferimento non disponibile nella biblioteca del Master")
    if not reference_is_trusted(record):
        raise HTTPException(409, "Il riferimento della biblioteca deve essere verificato")
    payload = reference_to_card_payload(record)
    if payload["card_type"] not in KINDS or not payload["name"].strip():
        raise HTTPException(422, "Riferimento non valido per il bottino")
    return {"type": payload["card_type"], "name": payload["name"],
            "description": payload["description"], "story": payload["story"],
            "language": payload["content_language"],
            "attributes": {k: v for k, v in payload["attributes"].items() if k in REWARD_FIELDS},
            "user_id": issuer}


def fingerprint(source):
    visible = {k: v for k, v in source.items() if k != "user_id"}
    return hashlib.sha256(json.dumps(visible, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()).hexdigest()


async def card_source(id_, db, owner=None):
    query = {"id": id_}
    if owner is not None:
        query["user_id"] = owner
    card = await db.cards.find_one(query)
    if not card:
        raise HTTPException(404, "Carta della ricompensa non disponibile")
    if is_sealed_mystery(card):
        raise HTTPException(409, "Questa carta è ancora misteriosa: attendi la rivelazione del Master")
    if card.get("type") not in KINDS or not str(card.get("name") or "").strip():
        raise HTTPException(422, "Scegli una carta di arma, armatura o oggetto con un nome")
    return card


async def read_offer(token, user_id, db):
    offer = read_invitation(token)
    legacy = "items" not in offer
    items = [{"kind": "card", "id": offer["id"], "version": offer["version"]}] if legacy else offer["items"]
    cards, missing = [], []
    for index, item in enumerate(items):
        ident = receipt_id(user_id, offer["nonce"] if legacy else f'{offer["nonce"]}:{index}')
        existing = await db.cards.find_one({"id": ident, "user_id": user_id})
        if existing:
            cards.append(existing)
            continue
        if item["kind"] == "library":
            source = await library_source(item["id"], offer["issuer"], db)
            if fingerprint(source) != item["fingerprint"]:
                raise HTTPException(409, "Il riferimento è cambiato: chiedi un nuovo collegamento al Master")
        else:
            source = await card_source(item["id"], db, offer.get("issuer"))
            if int(source.get("version", 0) or 0) != item["version"]:
                raise HTTPException(409, "La carta è stata modificata: chiedi un nuovo collegamento al Master")
        card = (await prepare_reward(source, user_id, ident, db)).model_dump()
        cards.append(card)
        missing.append(card)
    return cards, missing


def reward_response(cards, already_received):
    views = [reward_view(card) for card in cards]
    return {"cards": views, "card": views[0], "already_received": already_received}


@router.post("/rewards/create")
async def create_reward(body: RewardOffer, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    if body.card_id and not body.items:
        card = await card_source(body.card_id, db, user.user_id)
        token, expires = make_invitation(card["id"], int(card.get("version", 0) or 0))
    elif not body.card_id and body.items:
        if len({(item.kind, item.id) for item in body.items}) != len(body.items):
            raise HTTPException(422, "Non selezionare due volte la stessa ricompensa")
        entries = []
        for item in body.items:
            if item.kind == "card":
                card = await card_source(item.id, db, user.user_id)
                entries.append({"kind": "card", "id": item.id, "version": int(card.get("version", 0) or 0)})
            else:
                source = await library_source(item.id, user.user_id, db)
                entries.append({"kind": "library", "id": item.id, "fingerprint": fingerprint(source)})
        token, expires = make_bundle_invitation(entries, user.user_id)
    else:
        raise HTTPException(422, "Seleziona almeno una ricompensa")
    return {"token": token, "expires_at": expires}


@router.post("/rewards/preview")
async def preview_reward(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    cards, missing = await read_offer(body.token, user.user_id, db)
    return reward_response(cards, not missing)


@router.post("/rewards/claim")
async def claim_reward(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    cards, missing = await read_offer(body.token, user.user_id, db)
    received = not missing
    if missing:
        try:
            # One atomic multi-row insert; IDs are stable across retries.
            if len(missing) == 1:
                await db.cards.insert_one(missing[0])
            else:
                await db.cards.insert_many(missing)
        except Exception as exc:
            saved = [await db.cards.find_one({"id": card["id"], "user_id": user.user_id}) for card in cards]
            if not all(saved):
                raise HTTPException(409, "Salvataggio non confermato: riprova la ricezione") from exc
            cards, received = saved, True
    return reward_response(cards, received)


class MysteryOffer(BaseModel):
    item: RewardSelection
    title: str = Field(default="Oggetto misterioso", min_length=1, max_length=80)
    hint: str = Field(default="", max_length=360)


async def mystery_source(item, owner, db):
    return (await library_source(item["id"], owner, db) if item["kind"] == "library"
            else await card_source(item["id"], db, owner))


@router.post("/rewards/mystery/create")
async def create_mystery(body: MysteryOffer, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    title = body.title.strip()
    if not title:
        raise HTTPException(422, "Inserisci un nome misterioso")
    item = body.item.model_dump()
    # Check that the selected source really belongs to the Master, and can be
    # shared, before issuing either capability. No secret goes in the claim.
    await mystery_source(item, user.user_id, db)
    claim, release, claim_exp, reveal_exp = make_mystery_links(title, body.hint.strip(), user.user_id, item)
    return {"token": claim, "reveal_token": release, "expires_at": claim_exp, "reveal_expires_at": reveal_exp}


async def mystery_placeholder(token, user_id, db):
    offer = read_mystery_claim(token)
    ident = mystery_receipt_id(user_id, offer["nonce"])
    existing = await db.cards.find_one({"id": ident, "user_id": user_id})
    if existing:
        return existing, True
    # This is deliberately not a redacted copy: there is no secret in its
    # description, artwork, name, reference IDs, QR payload or history.
    card = Card(id=ident, user_id=user_id, type="item", name=offer["title"],
                description=offer["hint"] or "La vera natura di questo oggetto è ancora sconosciuta.",
                attributes={"tipo": "Non identificato", MYSTERY_ATTRIBUTE: {"state": "sealed"}})
    return card.model_dump(), False


@router.post("/rewards/mystery/preview")
async def preview_mystery(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    # If already revealed, the old claim link stays a harmless idempotent
    # shortcut to the player's own card (never creates another sealed copy).
    card, received = await mystery_placeholder(body.token, user.user_id, db)
    return reward_response([card], received)


@router.post("/rewards/mystery/claim")
async def claim_mystery(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    card, received = await mystery_placeholder(body.token, user.user_id, db)
    if not received:
        try:
            await db.cards.insert_one(card)
        except Exception as exc:
            card = await db.cards.find_one({"id": card["id"], "user_id": user.user_id})
            if not card:
                raise HTTPException(409, "Salvataggio non confermato: riprova la ricezione") from exc
            received = True
    return reward_response([card], received)


async def pending_revelation(token, user_id, db):
    offer = read_mystery_release(token)
    ident = mystery_receipt_id(user_id, offer["nonce"])
    existing = await db.cards.find_one({"id": ident, "user_id": user_id})
    if not existing:
        raise HTTPException(404, "Prima ritira la carta misteriosa dal collegamento originale del Master")
    if not is_sealed_mystery(existing):
        # Reopening an old link must never overwrite edits to a revealed card.
        return existing, existing, True
    # Read the selected source as it exists at the moment of revelation,
    # always scoped to the signed Master. This allows intended upgrades or
    # corrections during a campaign without an irreversible stale link.
    source = await mystery_source(offer["item"], offer["issuer"], db)
    revealed = (await prepare_reward(source, user_id, ident, db)).model_dump()
    revealed["attributes"][MYSTERY_ATTRIBUTE] = {
        "state": "revealed", "found_as": existing["name"], "revealed_at": utc_now(),
    }
    # Stable identity, original acquisition date and any private player history
    # survive; only the card-facing data changes.
    revealed["created_at"] = existing.get("created_at", revealed["created_at"])
    revealed["version"] = existing.get("version", 0)
    return existing, revealed, False


@router.post("/rewards/mystery/reveal-preview")
async def preview_revelation(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    _, revealed, done = await pending_revelation(body.token, user.user_id, db)
    return reward_response([revealed], done)


@router.post("/rewards/mystery/reveal")
async def reveal_mystery(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    existing, revealed, done = await pending_revelation(body.token, user.user_id, db)
    if not done:
        version = int(existing.get("version", 0) or 0)
        updates = {key: copy.deepcopy(revealed[key]) for key in PUBLIC_FIELDS if key != "id" and key in revealed}
        updates.update({"version": version + 1, "updated_at": utc_now()})
        result = await db.cards.update_one(
            {"id": existing["id"], "user_id": user.user_id, "version": version}, {"$set": updates}
        )
        if result.matched_count == 0:
            saved = await db.cards.find_one({"id": existing["id"], "user_id": user.user_id})
            if not saved or is_sealed_mystery(saved):
                raise HTTPException(409, "La carta è cambiata: riprova la rivelazione")
            revealed, done = saved, True
        else:
            revealed = {**existing, **updates}
    return reward_response([revealed], done)
