"""A Master can offer an independent reward copy to a player by a signed link."""
import copy
from fastapi import APIRouter, Depends, HTTPException, Response
from pydantic import BaseModel, Field

from core.auth import get_current_user
from core.db import get_db, SupabaseDatabase
from schemas.cards import Card
from schemas.users import User
from services.reward_tokens import (
    KINDS, MAX_TOKEN, SHARED_ART_PREFIX, make_invitation, read_invitation,
    make_shared_artwork, read_shared_artwork, receipt_id,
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


class RewardOffer(BaseModel):
    card_id: str = Field(min_length=1, max_length=160)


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


async def read_offer(token, user_id, db):
    offer = read_invitation(token)
    ident = receipt_id(user_id, offer["nonce"])
    existing = await db.cards.find_one({"id": ident, "user_id": user_id})
    if existing:
        return existing, True
    source = await db.cards.find_one({"id": offer["id"]})
    if not source or source.get("type") not in KINDS:
        raise HTTPException(404, "La carta della ricompensa non è più disponibile")
    if int(source.get("version", 0) or 0) != offer["version"]:
        raise HTTPException(409, "La carta è stata modificata: chiedi un nuovo collegamento al Master")
    return (await prepare_reward(source, user_id, ident, db)).model_dump(), False


@router.post("/rewards/create")
async def create_reward(body: RewardOffer, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    card = await db.cards.find_one({"id": body.card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(404, "Carta non trovata")
    if card.get("type") not in KINDS or not str(card.get("name") or "").strip():
        raise HTTPException(422, "Scegli una carta di arma, armatura o oggetto con un nome")
    token, expires = make_invitation(card["id"], int(card.get("version", 0) or 0))
    return {"token": token, "expires_at": expires}


@router.post("/rewards/preview")
async def preview_reward(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    card, received = await read_offer(body.token, user.user_id, db)
    return {"card": reward_view(card), "already_received": received}


@router.post("/rewards/claim")
async def claim_reward(body: RewardCode, response: Response, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    response.headers["Cache-Control"] = "no-store"
    card, received = await read_offer(body.token, user.user_id, db)
    if not received:
        try:
            await db.cards.insert_one(card)
        except Exception as exc:
            # A replay or simultaneous second request reuses the same recipient
            # copy. Never delete existing cards to recover from a failed insert.
            saved = await db.cards.find_one({"id": card["id"], "user_id": user.user_id})
            if not saved:
                raise HTTPException(409, "Salvataggio non confermato: riprova la ricezione") from exc
            card, received = saved, True
    return {"card": reward_view(card), "already_received": received}
