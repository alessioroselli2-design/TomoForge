import copy
import logging
import uuid
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException
from reference_library import reference_is_trusted, reference_rule_source, reference_snapshot_changed, reference_to_card_payload

from core.auth import get_current_user
from core.config import utc_now
from core.db import get_db, SupabaseDatabase
from schemas.cards import (
    Card, CardCreate, CardUpdate, CardVersionInput,
    BatchCardInput, LinkedCardInput, ManualCompletionInput, ReferenceUpdateInput, approved_back_payload,
)
from schemas.users import User
from services.cards import (
    append_card_history,
    apply_history_entry,
    insert_cards_atomically,
    manual_completion_preview_for_card,
    merge_source_refs,
    normalize_generic_spell_links,
    reference_records_by_id,
    reference_snapshot_for_card,
    reference_snapshots_for_card,
    reference_update_report,
    refresh_derived_attributes,
    remove_unlinked_reference_attributes,
    resolve_reference_provenance,
    resolve_spell_provenance,
    rule_sources_for_card,
    save_card_versioned,
)
from services.character_rules import validate_multiclass_card
from services.reward_tokens import is_sealed_mystery
from services.library import (
    card_response,
    private_reference_records,
    public_card_payload,
    public_reference_update,
)

router = APIRouter()
logger = logging.getLogger("tomeforge")


def validate_card_composition(card_type, attributes, *, previous=None):
    if card_type != "character":
        return
    try:
        validate_multiclass_card(attributes or {}, previous=previous)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc


def card_history_view(history: list[dict]) -> list[dict]:
    return public_card_payload({"change_history": history or []})["change_history"]


@router.post("/cards", response_model=Card)
async def create_card(body: CardCreate, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    data = body.model_dump(exclude_none=True)
    validate_card_composition(data.get("type"), data.get("attributes"))
    data["back"] = approved_back_payload(data.get("type", "custom"), data.get("back"))
    generic_reference_ids, legacy_spell_ids = await normalize_generic_spell_links(
        user.user_id, data.get("reference_ids", []), data.get("spell_ids", []), db=db
    )
    reference_ids, reference_sources = await resolve_reference_provenance(user.user_id, generic_reference_ids, db=db)
    spell_ids, spell_sources = await resolve_spell_provenance(user.user_id, legacy_spell_ids, db=db)
    data["reference_ids"] = reference_ids
    data["spell_ids"] = spell_ids
    data["source_refs"] = merge_source_refs(reference_sources, spell_sources)
    data["rule_sources"] = await rule_sources_for_card(user.user_id, reference_ids, spell_ids, db=db)
    data["attributes"] = remove_unlinked_reference_attributes(data.get("attributes", {}), reference_ids)
    records_by_id = await reference_records_by_id(user.user_id, reference_ids, db=db)
    data["reference_snapshots"] = reference_snapshots_for_card(
        [], records_by_id, reference_ids, data.get("type", "custom"), utc_now()
    )
    card = Card(user_id=user.user_id, **data)
    await db.cards.insert_one(card.model_dump())
    return card_response(card.model_dump())


@router.post("/cards/batch")
async def create_batch_cards(body: BatchCardInput, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    """Create a small verified set, without AI or an artwork upload."""
    ids = list(dict.fromkeys(body.reference_ids))
    if any(not isinstance(value, str) or not value.strip() or len(value) > 160 for value in ids):
        raise HTTPException(status_code=400, detail="Riferimento non valido")
    allowed = {"spell", "class", "subclass", "feature", "race", "monster", "feat", "item", "weapon", "armor"}
    records = await private_reference_records(user.user_id, db=db, reference_ids=set(ids))
    by_id = {record["id"]: record for record in records}
    if set(by_id) != set(ids):
        raise HTTPException(status_code=404, detail="Uno o più riferimenti non sono disponibili nella tua biblioteca")
    if any(not reference_is_trusted(record) for record in records):
        raise HTTPException(status_code=409, detail="Sono consentiti soltanto riferimenti verificati")
    prepared = []
    for rid in ids:
        record = by_id[rid]
        payload = reference_to_card_payload(record)
        if payload["card_type"] not in allowed:
            raise HTTPException(status_code=400, detail="Uno o più riferimenti non appartengono alle categorie supportate")
        # A stable ID for batch-created cards means a repeat or interrupted
        # response cannot create a second batch copy of the same reference.
        card_id = str(uuid.uuid5(uuid.NAMESPACE_URL, f"tomeforge:batch:v1:{user.user_id}:{rid}"))
        prepared.append(Card(
            id=card_id, user_id=user.user_id, type=payload["card_type"],
            name=payload["name"], description=payload["description"], story=payload["story"],
            language=payload["content_language"], attributes=payload["attributes"],
            reference_ids=[rid], source_refs=payload["source_refs"],
            rule_sources=[reference_rule_source(record)],
            reference_snapshots=[reference_snapshot_for_card(record, payload["card_type"], utc_now())],
        ))
    target_ids = [card.id for card in prepared]

    async def existing_rows():
        rows = await db.cards.find({"user_id": user.user_id, "id": {"$in": target_ids}}).to_list(20)
        return {row["id"]: row for row in rows}

    before = await existing_rows()
    missing = [card for card in prepared if card.id not in before]
    if missing:
        try:
            # One PostgreSQL multi-row insert. Do not delete rows on a retry
            # or conflict, because another request may have already saved them.
            await db.cards.insert_many([card.model_dump() for card in missing])
        except Exception:
            recovered = await existing_rows()
            if not all(card.id in recovered for card in prepared):
                raise HTTPException(status_code=409, detail="Salvataggio non confermato. Riprova: le carte già create non saranno duplicate.")
            return {"created": 0, "reused": len(prepared),
                    "cards": [{"id": card.id, "name": recovered[card.id].get("name", card.name), "type": recovered[card.id].get("type", card.type)} for card in prepared]}
    return {"created": len(missing), "reused": len(before),
            "cards": [{"id": card.id, "name": before.get(card.id, {}).get("name", card.name), "type": before.get(card.id, {}).get("type", card.type)} for card in prepared]}


@router.get("/cards", response_model=List[Card])
async def list_cards(type: Optional[str] = None, search: Optional[str] = None, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    cards = await db.cards.find({"user_id": user.user_id}).sort("created_at", -1).to_list(1000)
    if type and type != "all":
        cards = [card for card in cards if card.get("type") == type]
    if search:
        needle = search.casefold()
        cards = [card for card in cards if needle in card.get("name", "").casefold()]
    return [card_response(card) for card in cards]


@router.get("/cards/{card_id}", response_model=Card)
async def get_card(card_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    return card_response(card)


@router.put("/cards/{card_id}", response_model=Card)
async def update_card(card_id: str, body: CardUpdate, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    if is_sealed_mystery(card):
        raise HTTPException(409, "La carta è misteriosa: attendi la rivelazione del Master prima di modificarla")
    before_card = copy.deepcopy(card)
    updates = body.model_dump(exclude_none=True)
    expected_version = updates.pop("version")
    validate_card_composition(
        updates.get("type", card.get("type")),
        updates.get("attributes", card.get("attributes")),
        previous=card.get("attributes") if card.get("type") == "character" else None,
    )
    if "type" in updates or "back" in updates:
        updates["back"] = approved_back_payload(
            updates.get("type", card.get("type", "custom")),
            updates.get("back", card.get("back")),
        )
    if "reference_ids" in updates or "spell_ids" in updates:
        generic_reference_ids, legacy_spell_ids = await normalize_generic_spell_links(
            user.user_id,
            updates.get("reference_ids", card.get("reference_ids", [])),
            updates.get("spell_ids", card.get("spell_ids", [])),
            db=db,
        )
        reference_ids, reference_sources = await resolve_reference_provenance(
            user.user_id, generic_reference_ids, db=db
        )
        spell_ids, spell_sources = await resolve_spell_provenance(
            user.user_id, legacy_spell_ids, db=db
        )
        updates["reference_ids"] = reference_ids
        updates["spell_ids"] = spell_ids
        updates["source_refs"] = merge_source_refs(reference_sources, spell_sources)
        updates["rule_sources"] = await rule_sources_for_card(user.user_id, reference_ids, spell_ids, db=db)
        updates["attributes"] = remove_unlinked_reference_attributes(
            updates.get("attributes", card.get("attributes", {})),
            reference_ids,
        )
        records_by_id = await reference_records_by_id(user.user_id, reference_ids, db=db)
        updates["reference_snapshots"] = reference_snapshots_for_card(
            card.get("reference_snapshots", []),
            records_by_id,
            reference_ids,
            updates.get("type", card.get("type", "custom")),
            utc_now(),
        )
    else:
        updates.pop("source_refs", None)
        updates.pop("rule_sources", None)
    updates["updated_at"] = utc_now()
    after_card = copy.deepcopy(card)
    after_card.update(updates)
    updates["change_history"] = append_card_history(
        card.get("change_history", []),
        before_card,
        after_card,
        "user",
        "update",
    )
    await save_card_versioned(card, user.user_id, updates, expected_version, db=db)
    return card_response(card)


@router.get("/cards/{card_id}/reference-updates")
async def card_reference_updates(card_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    """Return changed linked references and their saved/current private snapshots."""
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    records_by_id = await reference_records_by_id(user.user_id, card.get("reference_ids") or [], db=db)
    updates = reference_update_report(card, records_by_id)
    return {
        "updates": [public_reference_update(update) for update in updates],
        "updated_count": sum(update["status"] == "updated" for update in updates),
        "untracked_count": sum(update["status"] == "untracked" for update in updates),
    }


@router.post("/cards/{card_id}/manual-completion", response_model=Card)
async def complete_card_from_manuals(
    card_id: str,
    body: ManualCompletionInput,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Save a server-derived manual completion as a distinct, undoable event."""
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    if card.get("type") != "character":
        raise HTTPException(status_code=400, detail="Il completamento dai manuali è disponibile solo per i personaggi")

    before_card = copy.deepcopy(card)
    after_card = copy.deepcopy(card)
    completed_attributes, _changes, source_ids = await manual_completion_preview_for_card(card, user.user_id, db=db)
    after_card["attributes"] = completed_attributes
    history = append_card_history(
        card.get("change_history", []),
        before_card,
        after_card,
        "manual",
        "manual_completion",
        source_ids,
    )
    updates = {
        "attributes": after_card["attributes"],
        "change_history": history,
        "updated_at": utc_now(),
    }
    await save_card_versioned(card, user.user_id, updates, body.version, db=db)
    return card_response(card)


@router.get("/cards/{card_id}/level-up-preview")
async def character_level_up_preview(card_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    """Read-only suggestions from the existing trusted single-class progression."""
    from reference_library import normalize_reference_name
    from services.character_rules import casting_defaults, integer, is_2014

    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    if card.get("type") != "character":
        raise HTTPException(status_code=400, detail="Disponibile solo per i personaggi")
    attributes = card.get("attributes") or {}
    level = integer(attributes.get("livello"), 1, 19)
    if level is None:
        raise HTTPException(status_code=400, detail="Il livello deve essere compreso tra 1 e 19")
    result = {"version": card.get("version", 0), "current": {}, "next": {}, "hit_die": None}
    name = normalize_reference_name(str(attributes.get("classe") or ""))
    if not name or any(attributes.get(key) for key in ("multiclasse", "multiclass", "classi_multiple", "livelli_classi")):
        return result
    # Do not silently use the 2014 table for a character explicitly using 2024
    # rules. The player can still enter the level-up numbers manually.
    editions = {str(ref.get("ruleset", "")).strip() for ref in card.get("source_refs") or [] if isinstance(ref, dict)}
    if "2024" in editions or "2024" in str(attributes.get("regolamento") or ""):
        return result
    records = await private_reference_records(user.user_id, db=db, reference_types={"class"}, normalized_names={name})
    candidates = [r for r in records if r.get("reference_type") == "class"
                  and r.get("normalized_name") == name and reference_is_trusted(r) and is_2014(r)]
    if not candidates:
        return result
    # Compare every matching trusted source; conflicting suggestions are not applied.
    proposals = []
    for record in candidates:
        current = casting_defaults(attributes, record)
        following = casting_defaults({**attributes, "livello": str(level + 1)}, record)
        proposals.append((current, following, (record.get("attributes") or {}).get("dado_vita")))
    if all(proposal == proposals[0] for proposal in proposals):
        result["current"], result["next"], result["hit_die"] = proposals[0]
    return result


@router.get("/cards/{card_id}/manual-completion-preview")
async def card_manual_completion_preview(card_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    """Calculate the exact trusted fields that a manual completion would add."""
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    if card.get("type") != "character":
        raise HTTPException(status_code=400, detail="Il completamento dai manuali è disponibile solo per i personaggi")
    attributes, changes, reference_ids = await manual_completion_preview_for_card(card, user.user_id, db=db)
    return {"attributes": attributes, "changes": changes, "reference_ids": reference_ids, "version": card.get("version", 0)}


@router.post("/cards/{card_id}/reference-updates")
async def refresh_card_reference_updates(
    card_id: str,
    body: ReferenceUpdateInput,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Apply selected current reference values without overwriting manual choices."""
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    before_card = copy.deepcopy(card)
    linked_ids = list(dict.fromkeys(card.get("reference_ids") or []))
    requested_ids = list(dict.fromkeys(body.reference_ids or linked_ids))
    if not set(requested_ids).issubset(linked_ids):
        raise HTTPException(status_code=400, detail="Puoi aggiornare solo riferimenti già collegati alla carta")
    records_by_id = await reference_records_by_id(user.user_id, requested_ids, db=db)
    missing = [reference_id for reference_id in requested_ids if reference_id not in records_by_id]
    if missing:
        raise HTTPException(status_code=404, detail="Uno o più riferimenti normativi non sono più disponibili")
    unverified = [reference_id for reference_id in requested_ids if not reference_is_trusted(records_by_id[reference_id])]
    if unverified:
        raise HTTPException(
            status_code=409,
            detail="Un riferimento aggiornato è da verificare e non può sostituire dati regolamentari.",
        )

    snapshots_by_id = {
        snapshot.get("reference_id"): snapshot
        for snapshot in card.get("reference_snapshots") or []
        if snapshot.get("reference_id")
    }
    attributes = copy.deepcopy(card.get("attributes") or {})
    protected_fields: dict[str, list[str]] = {}
    refreshed_ids = []
    for reference_id in requested_ids:
        previous = snapshots_by_id.get(reference_id)
        current = reference_snapshot_for_card(records_by_id[reference_id], card.get("type", "custom"), utc_now())
        if previous and reference_snapshot_changed(previous, records_by_id[reference_id]):
            attributes, protected = refresh_derived_attributes(attributes, previous, current)
            if protected:
                protected_fields[reference_id] = protected
            if card.get("type") != "character":
                for field, prior_value in (previous.get("derived_card_fields") or {}).items():
                    next_value = (current.get("derived_card_fields") or {}).get(field)
                    if card.get(field) == prior_value:
                        card[field] = next_value
                    elif card.get(field) != next_value:
                        protected_fields.setdefault(reference_id, []).append(field)
            refreshed_ids.append(reference_id)
            snapshots_by_id[reference_id] = current
        elif not previous:
            snapshots_by_id[reference_id] = current

    snapshots = [
        snapshots_by_id[reference_id]
        for reference_id in linked_ids
        if reference_id in snapshots_by_id
    ]
    updates = {
        "attributes": attributes,
        "reference_snapshots": snapshots,
        "updated_at": utc_now(),
    }
    for field in ("name", "description", "story", "language"):
        if field in card:
            updates[field] = card[field]
    after_card = copy.deepcopy(card)
    after_card.update(updates)
    updates["change_history"] = append_card_history(
        card.get("change_history", []),
        before_card,
        after_card,
        "manual",
        "reference_update",
        requested_ids,
    )
    await save_card_versioned(card, user.user_id, updates, body.version, db=db)
    return {
        "card": card_response(card),
        "updated_reference_ids": refreshed_ids,
        "protected_fields": protected_fields,
    }


@router.get("/cards/{card_id}/history")
async def card_history(card_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    """Return the short, account-scoped audit trail for a card."""
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    history = card_history_view(card.get("change_history", []))
    return {
        "history": history,
        "can_undo": any(not entry.get("undone") for entry in history),
        "can_redo": any(entry.get("undone") for entry in history),
    }


@router.post("/cards/{card_id}/history/undo")
async def undo_card_change(
    card_id: str,
    body: CardVersionInput,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Undo the latest saved user or manual change without crossing accounts."""
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    history = copy.deepcopy(card.get("change_history") or [])
    target = next((entry for entry in reversed(history) if not entry.get("undone")), None)
    if not target:
        raise HTTPException(status_code=409, detail="Non ci sono modifiche da annullare")

    restored = apply_history_entry(card, target, "before")
    target["undone"] = True
    updates = {
        field: restored[field]
        for field in target.get("before", {})
        if field in restored
    }
    updates["change_history"] = history
    updates["updated_at"] = utc_now()
    await save_card_versioned(card, user.user_id, updates, body.version, db=db)
    return {
        "card": card_response(card),
        "history": card_history_view(history),
        "entry": card_history_view([target])[0],
    }


@router.post("/cards/{card_id}/history/redo")
async def redo_card_change(
    card_id: str,
    body: CardVersionInput,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Restore the most recently undone change while the redo branch is intact."""
    card = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    history = copy.deepcopy(card.get("change_history") or [])
    target = next((entry for entry in history if entry.get("undone")), None)
    if not target:
        raise HTTPException(status_code=409, detail="Non ci sono modifiche da ripristinare")

    restored = apply_history_entry(card, target, "after")
    target["undone"] = False
    updates = {
        field: restored[field]
        for field in target.get("after", {})
        if field in restored
    }
    updates["change_history"] = history
    updates["updated_at"] = utc_now()
    await save_card_versioned(card, user.user_id, updates, body.version, db=db)
    return {
        "card": card_response(card),
        "history": card_history_view(history),
        "entry": card_history_view([target])[0],
    }


@router.delete("/cards/{card_id}")
async def delete_card(
    card_id: str,
    body: CardVersionInput,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    result = await db.cards.delete_one({
        "id": card_id,
        "user_id": user.user_id,
        "version": body.version,
    })
    if result.deleted_count == 0:
        current = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
        if current:
            raise HTTPException(
                status_code=409,
                detail="La scheda è stata modificata altrove. Ricaricala prima di eliminarla.",
            )
        raise HTTPException(status_code=404, detail="Carta non trovata")
    return {"ok": True}


@router.post("/cards/{card_id}/linked", response_model=List[Card])
async def create_linked_cards(
    card_id: str,
    body: LinkedCardInput,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Create printable rule cards from a character's selected references."""
    character = await db.cards.find_one({"id": card_id, "user_id": user.user_id})
    if not character:
        raise HTTPException(status_code=404, detail="Personaggio non trovato")
    if character.get("type") != "character":
        raise HTTPException(status_code=400, detail="Le carte collegate partono da un personaggio")

    persisted_ids = list(dict.fromkeys(character.get("reference_ids") or []))
    requested_ids = body.reference_ids or persisted_ids
    requested_ids = list(dict.fromkeys(requested_ids))
    if not requested_ids:
        raise HTTPException(status_code=400, detail="Il personaggio non ha riferimenti normativi selezionati")
    if not set(requested_ids).issubset(persisted_ids):
        raise HTTPException(status_code=400, detail="Puoi creare carte solo dai riferimenti già collegati al personaggio")

    records_by_id = {
        record["id"]: record
        for record in await private_reference_records(user.user_id, db=db)
        if record.get("id") in requested_ids
    }
    if len(records_by_id) != len(requested_ids):
        raise HTTPException(status_code=404, detail="Uno o più riferimenti normativi non sono più disponibili")
    if any(not reference_is_trusted(record) for record in records_by_id.values()):
        raise HTTPException(
            status_code=409,
            detail="I riferimenti da verificare non possono generare carte regolamentari.",
        )

    original_version = int(character.get("version", 0) or 0)
    original_updated_at = character.get("updated_at")
    await save_card_versioned(
        character,
        user.user_id,
        {"updated_at": utc_now()},
        body.version,
        db=db,
    )

    from schemas.cards import Card as CardModel
    created = []
    for reference_id in requested_ids:
        record = records_by_id[reference_id]
        payload = reference_to_card_payload(record)
        card = CardModel(
            user_id=user.user_id,
            type=payload["card_type"],
            name=payload["name"],
            description=payload["description"],
            story=payload["story"],
            language=payload["content_language"],
            attributes=payload["attributes"],
            reference_ids=[reference_id],
            rule_sources=[reference_rule_source(record)],
            source_refs=payload["source_refs"],
            reference_snapshots=[reference_snapshot_for_card(record, payload["card_type"], utc_now())],
        )
        created.append(card)

    try:
        await insert_cards_atomically(created, db=db)
    except Exception:
        rollback_updates = {"version": original_version}
        if original_updated_at is not None:
            rollback_updates["updated_at"] = original_updated_at
        try:
            await db.cards.update_one(
                {
                    "id": character["id"],
                    "user_id": user.user_id,
                    "version": original_version + 1,
                },
                {"$set": rollback_updates},
            )
            character.update(rollback_updates)
        except Exception:
            logger.exception("Failed to roll back character version after linked-card failure")
        raise

    return [card_response(card.model_dump()) for card in created]

