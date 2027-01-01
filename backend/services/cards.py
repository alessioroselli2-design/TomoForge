import copy
import logging
import re
import uuid
from typing import Any, Literal, Optional

from fastapi import HTTPException
from reference_library import (
    reference_is_trusted,
    reference_rule_source,
    reference_snapshot,
    reference_snapshot_change_fields,
    reference_snapshot_changed,
    reference_to_card_payload,
)

from core.config import utc_now
from core.db import db as _singleton_db
from services.spells import private_spell_records

logger = logging.getLogger("tomeforge")


def _is_empty_card_value(value: Any) -> bool:
    if value is None:
        return True
    if isinstance(value, str):
        return not value.strip()
    if isinstance(value, (list, dict)):
        return not value
    return False


CARD_HISTORY_LIMIT = 20
CARD_HISTORY_FIELDS = (
    "type", "custom_type", "name", "description", "story", "language",
    "attributes", "artwork_path", "frame", "appearance", "back",
    "reference_ids", "spell_ids", "rule_sources", "source_refs", "reference_snapshots",
)


def card_change_patch(before: dict, after: dict) -> tuple[dict, dict, list[str]]:
    """Return small before/after patches rather than duplicating whole cards."""
    previous: dict = {}
    current: dict = {}
    changed: list[str] = []
    for field in CARD_HISTORY_FIELDS:
        before_value = before.get(field)
        after_value = after.get(field)
        if before_value != after_value:
            previous[field] = copy.deepcopy(before_value)
            current[field] = copy.deepcopy(after_value)
            changed.append(field)
    return previous, current, changed


def append_card_history(
    history: list[dict],
    before: dict,
    after: dict,
    source: Literal["user", "manual"],
    action: Literal["update", "reference_update", "manual_completion"],
    reference_ids: Optional[list[str]] = None,
) -> list[dict]:
    """Append an account-owned card change, dropping redo entries after a new edit."""
    previous, current, changed = card_change_patch(before, after)
    if not changed:
        return copy.deepcopy(history or [])
    entry = {
        "id": str(uuid.uuid4()),
        "source": source,
        "action": action,
        "created_at": utc_now(),
        "changed_fields": changed,
        "before": previous,
        "after": current,
        "undone": False,
    }
    if reference_ids:
        entry["reference_ids"] = list(dict.fromkeys(reference_ids))
    active_history = [item for item in (history or []) if not item.get("undone")]
    return (active_history + [entry])[-CARD_HISTORY_LIMIT:]


def apply_history_entry(card: dict, entry: dict, direction: Literal["before", "after"]) -> dict:
    restored = copy.deepcopy(card)
    for field, value in (entry.get(direction) or {}).items():
        restored[field] = copy.deepcopy(value)
    return restored


async def save_card_versioned(card: dict, user_id: str, updates: dict, expected_version: int, *, db=None) -> dict:
    """Save only if this is still the version the caller read, avoiding lost edits."""
    _db = db if db is not None else _singleton_db
    stored_version = int(card.get("version", 0) or 0)
    if expected_version != stored_version:
        raise HTTPException(
            status_code=409,
            detail="La scheda è stata modificata altrove. Ricaricala prima di salvare o aggiornare le regole.",
        )
    saved_updates = {**updates, "version": stored_version + 1}
    result = await _db.cards.update_one(
        {"id": card["id"], "user_id": user_id, "version": stored_version},
        {"$set": saved_updates},
    )
    if result.matched_count == 0:
        raise HTTPException(
            status_code=409,
            detail="La scheda è stata modificata altrove. Ricaricala prima di salvare o aggiornare le regole.",
        )
    card.update(saved_updates)
    return card


async def insert_cards_atomically(cards: list, *, db=None) -> None:
    """Persist a linked-card set without exposing a partially written set."""
    _db = db if db is not None else _singleton_db
    documents = [card.model_dump() for card in cards]
    if not documents:
        return
    try:
        await _db.cards.insert_many(documents)
    except Exception:
        for document in documents:
            try:
                await _db.cards.delete_one({"id": document["id"]})
            except Exception:
                logger.exception("Failed to clean up a partially persisted linked card")
        raise


def character_default_fields(record: dict) -> tuple[tuple[str, Any], ...]:
    source = record.get("attributes") or {}
    reference_type = record.get("reference_type")
    if reference_type == "class":
        return (
            ("dadi_vita", source.get("dado_vita")),
            ("competenze", source.get("competenze")),
            ("tiri_salvezza", source.get("tiri_salvezza")),
        )
    if reference_type in {"race", "subrace"}:
        return (
            ("velocita", source.get("velocita")),
            ("linguaggi", source.get("linguaggi")),
            ("tratti_razza", source.get("tratti")),
        )
    if reference_type == "subclass":
        return (("abilita_sottoclasse", source.get("caratteristiche") or source.get("privilegi")),)
    return ()


def _verified_race_movement_base(attributes, completed, records, field_sources):
    """Mark only an actually missing, exact verified 2014 racial speed as
    base. A pre-existing character speed may already include class/feat
    adjustments and must never be silently reinterpreted."""
    from class_play_catalog import _source
    from reference_library import normalize_reference_name
    if not _is_empty_card_value(attributes.get("velocita")) or "2024" in str(attributes.get("regolamento") or ""):
        return False

    def speed_key(value):
        if not isinstance(value, (str, int, float)):
            return None
        raw = str(value).strip()
        first = re.split(r"[,;]\s*(?=[a-zA-Zà-ù])", raw, maxsplit=1)[0].strip()
        match = re.fullmatch(r"(\d+(?:[.,]\d+)?)\s*(?:metri|m)?", first, flags=re.IGNORECASE)
        if not match or not 0 <= float(match.group(1).replace(",", ".")) <= 1000:
            return None
        tail = raw[len(first):].strip()
        tail = re.sub(r"\bmetri\b", "m", tail.casefold())
        tail = re.sub(r"(\d),(\d)", r"\1.\2", tail)
        return float(match.group(1).replace(",", ".")), re.sub(r"\s+", "", tail)

    race = normalize_reference_name(str(attributes.get("razza") or ""))
    subrace = normalize_reference_name(str(attributes.get("sottorazza") or ""))
    def named(record):
        return normalize_reference_name(str(record.get("name") or ""))
    candidates = []
    for record in records:
        if record.get("reference_type") not in {"race", "subrace"} or not _source(record, "2014"):
            continue
        name = named(record)
        if not name or name not in {race, subrace}:
            continue
        speed = (record.get("attributes") or {}).get("velocita")
        key = speed_key(speed)
        if key is not None:
            priority = 2 if name == subrace and record.get("reference_type") == "subrace" else 1
            candidates.append((priority, record, speed, key))
    # A named subrace might change the walking speed. Its exact record must
    # resolve that value before applying it, rather than choosing a generic
    # parent even when that parent has a trusted speed.
    if subrace:
        candidates = [row for row in candidates if row[0] == 2]
        if not candidates:
            return True
    if not candidates:
        return False
    best = [row for row in candidates if row[0] == max(x[0] for x in candidates)]
    if any(row[3] != best[0][3] for row in best):
        return True  # do not fall back to an arbitrary conflicting speed
    _, record, speed, _ = best[0]
    completed["velocita"] = copy.deepcopy(speed)
    completed["velocita_base_gioco"] = {"version": 1, "origin": "race", "reference_id": record["id"]}
    for field in ("velocita", "velocita_base_gioco"):
        field_sources[field] = reference_rule_source(record)
    return True


def character_manual_defaults(records: list[dict], attributes: dict) -> dict:
    """Mirror only deterministic, missing character fields from trusted records."""
    completed = copy.deepcopy(attributes or {})
    for record in records:
        for field, value in character_default_fields(record):
            if _is_empty_card_value(completed.get(field)) and not _is_empty_card_value(value):
                completed[field] = copy.deepcopy(value)
    return completed


def reference_snapshot_for_card(record: dict, card_type: str, saved_at: str = "") -> dict:
    """Record both source text and the values that were derived from it."""
    snap = reference_snapshot(record, saved_at)
    if card_type != "character":
        return snap

    payload = reference_to_card_payload(record)
    derived = copy.deepcopy(payload.get("attributes") or {})
    reference_type = record.get("reference_type")
    name = record.get("name", "")
    reference_id = record.get("id", "")
    if reference_type == "class":
        derived["classe"] = name
    elif reference_type in {"race", "subrace"}:
        derived["razza"] = name
    elif reference_type == "subclass":
        derived["sottoclasse"] = name
    else:
        list_field = (
            "privilegi" if reference_type in {"class_feature", "ability", "feat"}
            else "incantesimi" if reference_type == "spell"
            else "equipaggiamento" if reference_type in {
                "weapon", "armor", "shield", "equipment", "tool", "magic_item",
                "vehicle", "ammunition", "mount", "trade_good", "service",
            }
            else ""
        )
        if list_field:
            derived[list_field] = [{
                "reference_id": reference_id,
                "nome": name,
                "descrizione": payload.get("description", ""),
            }]
    snap["derived_attributes"] = derived
    snap["derived_card_fields"] = {}
    return snap


async def reference_records_by_id(user_id: str, reference_ids: list[str], *, db=None) -> dict[str, dict]:
    from services.library import private_reference_records
    requested = set(reference_ids)
    return {
        record["id"]: record
        for record in await private_reference_records(user_id, db=db, reference_ids=set(requested))
        if record.get("id") in requested
    }


def reference_snapshots_for_card(
    existing_snapshots: list[dict],
    records_by_id: dict[str, dict],
    reference_ids: list[str],
    card_type: str,
    saved_at: str,
) -> list[dict]:
    """Keep acknowledged snapshots for existing links; baseline only new links."""
    existing_by_id = {
        snapshot.get("reference_id"): snapshot
        for snapshot in existing_snapshots or []
        if snapshot.get("reference_id")
    }
    snapshots = []
    for reference_id in reference_ids:
        if reference_id in existing_by_id:
            snapshots.append(existing_by_id[reference_id])
        elif reference_id in records_by_id:
            snapshots.append(reference_snapshot_for_card(records_by_id[reference_id], card_type, saved_at))
    return snapshots


async def resolve_reference_provenance(user_id: str, reference_ids: list[str], *, db=None) -> tuple[list[str], list[dict]]:
    """Validate selected reference records and derive their immutable provenance."""
    import json
    from services.library import private_reference_records
    requested_ids = list(dict.fromkeys(reference_id for reference_id in reference_ids if reference_id))
    if not requested_ids:
        return [], []
    records_by_id = {
        record["id"]: record
        for record in await private_reference_records(user_id, db=db, reference_ids=set(requested_ids))
        if record.get("id") in requested_ids
    }
    missing = [reference_id for reference_id in requested_ids if reference_id not in records_by_id]
    if missing:
        raise HTTPException(status_code=404, detail="Uno o più riferimenti normativi non sono più disponibili")
    unverified = [
        reference_id for reference_id in requested_ids
        if not reference_is_trusted(records_by_id[reference_id])
    ]
    if unverified:
        raise HTTPException(
            status_code=409,
            detail="Uno o più riferimenti sono da verificare e non possono essere collegati come dati certi.",
        )
    sources: list[dict] = []
    seen_sources: set[str] = set()
    for reference_id in requested_ids:
        for source in records_by_id[reference_id].get("source_refs", []):
            key = json.dumps(source, sort_keys=True, ensure_ascii=False)
            if key not in seen_sources:
                seen_sources.add(key)
                sources.append(source)
    return requested_ids, sources


async def normalize_generic_spell_links(
    user_id: str,
    reference_ids: list[str],
    spell_ids: list[str],
    *,
    db=None,
) -> tuple[list[str], list[str]]:
    """Move generic spell references out of the retired Grimorio ID list.

    Older editor drafts can still contain a generic private-reference ID in
    ``spell_ids``. Keeping it there makes card saving look in ``private_spells``
    and incorrectly report that the spell disappeared.
    """
    from services.library import private_reference_records

    requested_spell_ids = list(dict.fromkeys(spell_id for spell_id in spell_ids if spell_id))
    if not requested_spell_ids:
        return list(dict.fromkeys(reference_id for reference_id in reference_ids if reference_id)), []
    generic_spell_ids = {
        record["id"]
        for record in await private_reference_records(user_id, db=db, reference_ids=set(requested_spell_ids))
        if record.get("id") in requested_spell_ids and record.get("reference_type") == "spell"
    }
    normalized_reference_ids = list(dict.fromkeys([
        *(reference_id for reference_id in reference_ids if reference_id),
        *(spell_id for spell_id in requested_spell_ids if spell_id in generic_spell_ids),
    ]))
    legacy_spell_ids = [spell_id for spell_id in requested_spell_ids if spell_id not in generic_spell_ids]
    return normalized_reference_ids, legacy_spell_ids


async def resolve_spell_provenance(user_id: str, spell_ids: list[str], *, db=None) -> tuple[list[str], list[dict]]:
    """Validate private Grimorio entries and derive their manual/page links."""
    import json
    from reference_library import reference_review_reason
    requested_ids = list(dict.fromkeys(spell_id for spell_id in spell_ids if spell_id))
    if not requested_ids:
        return [], []
    records_by_id = {
        spell["id"]: spell
        for spell in await private_spell_records(user_id, db=db)
        if spell.get("id") in requested_ids
    }
    missing = [spell_id for spell_id in requested_ids if spell_id not in records_by_id]
    if missing:
        raise HTTPException(status_code=404, detail="Uno o più incantesimi del Grimorio non sono più disponibili")
    unverified = [spell_id for spell_id in requested_ids if not reference_is_trusted(records_by_id[spell_id])]
    if unverified:
        reason = reference_review_reason(records_by_id[unverified[0]])
        raise HTTPException(
            status_code=409,
            detail=reason or "Uno o più incantesimi sono da verificare e non possono essere collegati come dati certi.",
        )
    sources: list[dict] = []
    seen_sources: set[str] = set()
    for spell_id in requested_ids:
        for source in records_by_id[spell_id].get("source_refs", []):
            key = json.dumps(source, sort_keys=True, ensure_ascii=False)
            if key not in seen_sources:
                seen_sources.add(key)
                sources.append(source)
    return requested_ids, sources


def merge_source_refs(*source_groups: list[dict]) -> list[dict]:
    """Merge already-validated source metadata without trusting client input."""
    import json
    sources: list[dict] = []
    seen_sources: set[str] = set()
    for source_group in source_groups:
        for source in source_group:
            key = json.dumps(source, sort_keys=True, ensure_ascii=False)
            if key not in seen_sources:
                seen_sources.add(key)
                sources.append(source)
    return sources


async def rule_sources_for_card(user_id: str, reference_ids: list[str], spell_ids: list[str], *, db=None) -> list[dict]:
    """Build one safe manual/page entry for every server-validated linked rule."""
    from services.library import private_reference_records
    references = {
        record["id"]: record
        for record in await private_reference_records(user_id, db=db, reference_ids=set(reference_ids))
        if record.get("id") in reference_ids
    }
    spells = {
        spell["id"]: spell
        for spell in (await private_spell_records(user_id, db=db) if spell_ids else [])
        if spell.get("id") in spell_ids
    }
    return [
        reference_rule_source(references[reference_id])
        for reference_id in reference_ids
        if reference_id in references
    ] + [
        {
            "source_kind": "spell",
            "source_id": spell_id,
            "name": spells[spell_id].get("name", ""),
            "reference_type": "spell",
            "source_refs": spells[spell_id].get("source_refs", []),
        }
        for spell_id in spell_ids
        if spell_id in spells
    ]


async def _multiclass_manual_completion(card, user_id, *, db=None):
    """Use each chosen 2014 class's actual level and vetted source. Do not copy
    every subclass heading or secondary starting proficiencies into the sheet."""
    from services.library import private_reference_records
    from reference_library import normalize_reference_name
    from services.character_rules import (multiclass_manual_contexts, canonical_multiclass_name,
        multiclass_lookup_names, integer, feature_parent, CLASS_KEYS, SUBCLASS_KEYS)
    from class_play_catalog import _source, _progression

    attributes = card.get("attributes") or {}
    try:
        contexts = multiclass_manual_contexts(attributes)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    race_names = {normalize_reference_name(str(attributes.get(k) or "")) for k in ("razza", "sottorazza")}
    race_names.discard("")
    names = set(race_names)
    for context in contexts:
        names.update(multiclass_lookup_names(context["class"]))
        if context["subclass"]:
            names.add(context["subclass"])
    available = await private_reference_records(user_id, db=db, reference_types={"class", "subclass", "race", "subrace"}, normalized_names=names)
    verified = [r for r in available if reference_is_trusted(r)]
    context_sources = []
    for context in contexts:
        classes = [r for r in verified if r.get("reference_type") == "class" and canonical_multiclass_name(r.get("name")) == context["class"] and _source(r, "2014")]
        subs = [r for r in verified if context["subclass"] and r.get("reference_type") == "subclass" and normalize_reference_name(str(r.get("name") or "")) == context["subclass"] and canonical_multiclass_name(feature_parent(r, CLASS_KEYS)) == context["class"] and _source(r, "2014")]
        context_sources.append((context, classes, subs))
    completed = copy.deepcopy(attributes)
    field_sources = {}
    source_ids = []
    def add_source(record):
        if record["id"] not in source_ids:
            source_ids.append(record["id"])
    def fill(field, value, record):
        if _is_empty_card_value(completed.get(field)) and not _is_empty_card_value(value):
            completed[field] = copy.deepcopy(value)
            if record:
                field_sources[field] = reference_rule_source(record)
    resolved_speed = _verified_race_movement_base(attributes, completed, verified, field_sources)
    primary, first_classes, first_subs = context_sources[0]
    if first_classes:
        saves = [(r.get("attributes") or {}).get("tiri_salvezza") for r in first_classes]
        if saves and all(v == saves[0] for v in saves):
            fill("tiri_salvezza", saves[0], first_classes[0])
    if all(classes for _, classes, _ in context_sources):
        fill("dadi_vita", " + ".join(f"{ctx['level']}d{ctx['die']}" for ctx in contexts), first_classes[0])
        fill("bonus_competenza", f"+{2 + (sum(ctx['level'] for ctx in contexts) - 1) // 4}", first_classes[0])
    for record in verified:
        if record.get("reference_type") in ("race", "subrace") and normalize_reference_name(str(record.get("name") or "")) in race_names:
            add_source(record)
            for field, value in character_default_fields(record):
                if field != "velocita" or not resolved_speed:
                    fill(field, value, record)
    if first_subs:
        record = first_subs[0]
        summary = str(record.get("description") or "").strip()
        fill("descrizione_sottoclasse", {"nome": record["name"], "testo": summary, "source_id": record["id"]} if summary else None, record)
    original = completed.get("abilita_sottoclasse")
    entries = copy.deepcopy(original) if isinstance(original, list) else ([original] if original else [])
    existing_ids = {entry.get("reference_id") for entry in entries if isinstance(entry, dict) and not entry.get("source_feature_key")}
    existing_progression = {(entry.get("reference_id"), entry.get("source_feature_key")) for entry in entries if isinstance(entry, dict) and entry.get("source_feature_key")}
    manual_names = {normalize_reference_name(str((entry.get("nome") or entry.get("name") or "") if isinstance(entry, dict) else entry)) for entry in entries if not isinstance(entry, dict) or not entry.get("reference_id")}
    first_feature_source = None
    for context, classes, subs in context_sources:
        for record in [*classes, *subs]:
            add_source(record)
        candidates = {}
        for subclass in subs:
            for feature in await private_reference_records(user_id, db=db, reference_types={"class_feature"}, parent_subclass=subclass["name"]):
                candidates[feature["id"]] = feature
            for key in SUBCLASS_KEYS:
                for feature in await private_reference_records(user_id, db=db, reference_types={"class_feature"}, attribute_equals=(key, subclass["name"])):
                    candidates[feature["id"]] = feature
        matching = []
        for feature in candidates.values():
            attrs = feature.get("attributes") or {}
            required = integer(attrs.get("livello") or feature.get("level"))
            if (reference_is_trusted(feature) and _source(feature, "2014") and required and required <= context["level"]
                    and canonical_multiclass_name(feature_parent(feature, CLASS_KEYS)) == context["class"]
                    and feature_parent(feature, SUBCLASS_KEYS) == context["subclass"]):
                matching.append((required, feature))
        # Avoid duplicate copies of a named feature in the same subclass, but
        # distinguish two characters' different subclass grants with a shared name.
        seen_names = set()
        for required, feature in sorted(matching, key=lambda row: (row[0], row[1]["name"], row[1]["id"])):
            name = normalize_reference_name(feature["name"])
            if name in seen_names:
                continue
            seen_names.add(name)
            add_source(feature)
            if any((subclass["id"], f"progressione:{required}") in existing_progression for subclass in subs):
                continue  # Keep a previously imported complete tier instead of duplicating it.
            if feature["id"] in existing_ids or any(n == name or n.startswith(name + " ") for n in manual_names):
                continue
            attrs = feature.get("attributes") or {}
            benefits = attrs.get("benefici")
            description = "\n".join(benefits) if isinstance(benefits, list) and all(isinstance(item, str) for item in benefits) else feature.get("description") or ""
            entries.append({"reference_id": feature["id"], "nome": feature["name"], "descrizione": description, "livello": required,
                            "classe": context["class"], "sottoclasse": context["subclass"], "source_refs": copy.deepcopy(feature.get("source_refs") or [])})
            existing_ids.add(feature["id"])
            first_feature_source = first_feature_source or feature
        # When a trusted subclass supplies a structured tier but no separately
        # verified feature record for that tier, show its tier as a sourced
        # reference. Do not copy future levels or invent missing mechanics.
        linked_levels = {required for required, _ in matching}
        tiers = {}
        for subclass in subs:
            for row in _progression(subclass.get("attributes") or {}):
                level = row["level"]
                if level <= context["level"] and level not in linked_levels:
                    tiers.setdefault(level, []).append((subclass, row["label"]))
        for level, values in sorted(tiers.items()):
            record, label = values[0]
            if any(other_label != label for _, other_label in values):
                continue  # Conflicting reviewed tables require a source check.
            key = f"progressione:{level}"
            if (record["id"], key) in existing_progression:
                continue
            entries.append({"reference_id": record["id"], "source_feature_key": key,
                            "nome": f"{record['name']} · livello {level}", "descrizione": label, "livello": level,
                            "classe": context["class"], "sottoclasse": context["subclass"], "source_refs": copy.deepcopy(record.get("source_refs") or [])})
            existing_progression.add((record["id"], key))
            first_feature_source = first_feature_source or record
    if entries != original and entries:
        completed["abilita_sottoclasse"] = entries
        if first_feature_source:
            field_sources["abilita_sottoclasse"] = reference_rule_source(first_feature_source)
    changes = [{"field": field, "before": copy.deepcopy(attributes.get(field)), "after": copy.deepcopy(value), "rule_source": field_sources.get(field)}
               for field, value in completed.items() if value != attributes.get(field)]
    return completed, changes, source_ids


async def manual_completion_preview_for_card(card: dict, user_id: str, *, db=None) -> tuple[dict, list[dict], list[str]]:
    """Resolve exact, trusted manual records from the saved character identity."""
    from services.library import private_reference_records
    from reference_library import normalize_reference_name
    attributes = card.get("attributes") or {}
    if any(attributes.get(key) for key in ("multiclasse", "multiclass", "classi_multiple", "livelli_classi")):
        return await _multiclass_manual_completion(card, user_id, db=db)
    lookups = (
        (attributes.get("classe"), {"class"}),
        (attributes.get("sottoclasse"), {"subclass"}),
        (attributes.get("razza"), {"race", "subrace"}),
        (attributes.get("sottorazza"), {"subrace"}),
    )
    records: list[dict] = []
    seen_ids: set[str] = set()
    from services.character_rules import casting_defaults, eligible_subclass_features, SUBCLASS_KEYS
    linked_ids = set(card.get("reference_ids") or [])
    linked = await private_reference_records(user_id, db=db, reference_ids=linked_ids) if linked_ids else []
    # Resolve saved identity even when other links are already attached. Do not scan the spell/monster catalogue.
    names = {normalize_reference_name(str(query or "")) for query, _ in lookups}
    names.discard("")
    available = await private_reference_records(
        user_id, db=db, reference_types={"class", "subclass", "race", "subrace"}, normalized_names=names,
    )
    records = [record for record in linked if reference_is_trusted(record)]
    seen_ids = {record["id"] for record in records}
    for query, allowed_types in lookups:
        normalized_query = normalize_reference_name(str(query or ""))
        if not normalized_query:
            continue
        for record in available:
            if (
                record.get("reference_type") in allowed_types
                and record.get("normalized_name") == normalized_query
                and reference_is_trusted(record)
                and record.get("id") not in seen_ids
            ):
                records.append(record)
                seen_ids.add(record["id"])
    # Resolve only the saved subclass, with its exact parent class and attained level.
    cls_name = normalize_reference_name(str(attributes.get("classe") or ""))
    subclass_name = normalize_reference_name(str(attributes.get("sottoclasse") or ""))
    from services.character_rules import feature_parent, CLASS_KEYS
    subclasses = [r for r in records if r.get("reference_type") == "subclass"
                  and r.get("normalized_name") == subclass_name
                  and feature_parent(r, CLASS_KEYS) == cls_name]
    feature_candidates = {}
    for subclass in subclasses:
        for key in SUBCLASS_KEYS:
            for feature in await private_reference_records(
                user_id, db=db, reference_types={"class_feature"}, attribute_equals=(key, subclass["name"]),
            ):
                if reference_is_trusted(feature):
                    feature_candidates[feature["id"]] = feature
    features = eligible_subclass_features(list(feature_candidates.values()), attributes)
    completed = copy.deepcopy(attributes)
    field_sources: dict[str, dict] = {}
    resolved_speed = _verified_race_movement_base(attributes, completed, records, field_sources)
    for record in records:
        for field, value in character_default_fields(record):
            if field == "velocita" and resolved_speed:
                continue
            if _is_empty_card_value(completed.get(field)) and not _is_empty_card_value(value):
                completed[field] = copy.deepcopy(value)
                field_sources[field] = reference_rule_source(record)
    # Keep a sourced subclass summary separate from editable narrative text.
    if subclasses:
        record = subclasses[0]
        summary = str(record.get("description") or "").strip()
        previous = completed.get("descrizione_sottoclasse")
        if summary and (not isinstance(previous, dict) or previous.get("nome") != record.get("name") or not previous.get("testo")):
            completed["descrizione_sottoclasse"] = {"nome": record["name"], "testo": summary, "source_id": record["id"]}
            field_sources["descrizione_sottoclasse"] = reference_rule_source(record)
    # Derived mechanics are suggestions from a trusted 2014 class, not a copied slot table from OCR.
    for record in records:
        if record.get("reference_type") != "class":
            continue
        for field, value in casting_defaults(completed, record).items():
            if _is_empty_card_value(completed.get(field)) and not _is_empty_card_value(value):
                completed[field] = copy.deepcopy(value)
                field_sources[field] = reference_rule_source(record)
                field_sources[field]["derived_rule"] = "D&D Basic Rules 2014 — progressione e formule"
                field_sources[field]["rules_url"] = "https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes"
    if features:
        original = completed.get("abilita_sottoclasse")
        entries = copy.deepcopy(original) if isinstance(original, list) else ([original] if original else [])
        existing_ids = {entry.get("reference_id") for entry in entries if isinstance(entry, dict)}
        def entry_name(entry):
            return normalize_reference_name(str((entry.get("nome") or entry.get("name") or "") if isinstance(entry, dict) else entry))
        existing_names = {entry_name(entry) for entry in entries}
        for feature in features:
            name = normalize_reference_name(feature["name"])
            if feature["id"] in existing_ids or any(n == name or n.startswith(name + " ") for n in existing_names):
                continue
            attrs = feature.get("attributes") or {}
            description = feature.get("description") or ""
            benefits = attrs.get("benefici")
            if isinstance(benefits, list) and all(isinstance(item, str) for item in benefits):
                description = "\n".join(benefits) or description
            entries.append({"reference_id": feature["id"], "nome": feature["name"],
                            "descrizione": description, "livello": attrs.get("livello"),
                            "source_refs": copy.deepcopy(feature.get("source_refs") or [])})
            existing_names.add(name)
        if entries != original:
            completed["abilita_sottoclasse"] = entries
            field_sources["abilita_sottoclasse"] = reference_rule_source(subclasses[0])
    records.extend(feature for feature in features if feature["id"] not in seen_ids)
    changes = [
        {
            "field": field,
            "before": copy.deepcopy(attributes.get(field)),
            "after": copy.deepcopy(completed[field]),
            "rule_source": field_sources.get(field),
        }
        for field in completed
        if completed[field] != attributes.get(field)
    ]
    return completed, changes, [record["id"] for record in records]


def refresh_derived_attributes(attributes: dict, old_snapshot: dict, new_snapshot: dict) -> tuple[dict, list[str]]:
    """Refresh only values that still equal the prior derived version."""
    refreshed = copy.deepcopy(attributes or {})
    protected: list[str] = []
    old_values = old_snapshot.get("derived_attributes") or {}
    new_values = new_snapshot.get("derived_attributes") or {}
    reference_id = old_snapshot.get("reference_id")
    for field, new_value in new_values.items():
        old_value = old_values.get(field)
        current_value = refreshed.get(field)
        if (
            isinstance(new_value, list)
            and all(isinstance(entry, dict) and entry.get("reference_id") == reference_id for entry in new_value)
        ):
            current_entries = current_value if isinstance(current_value, list) else []
            old_entries = old_value if isinstance(old_value, list) else []
            matching_entries = [
                entry for entry in current_entries
                if isinstance(entry, dict) and entry.get("reference_id") == reference_id
            ]
            untouched_entries = [
                entry for entry in current_entries
                if not (isinstance(entry, dict) and entry.get("reference_id") == reference_id)
            ]
            manual_entries = [entry for entry in matching_entries if entry not in old_entries]
            if manual_entries or (old_entries and not matching_entries):
                refreshed[field] = untouched_entries + copy.deepcopy(manual_entries)
                protected.append(field)
            else:
                refreshed[field] = untouched_entries + copy.deepcopy(new_value)
        elif _is_empty_card_value(current_value) or current_value == old_value:
            refreshed[field] = copy.deepcopy(new_value)
        elif current_value != new_value:
            protected.append(field)
    return refreshed, protected


def reference_update_report(card: dict, records_by_id: dict[str, dict]) -> list[dict]:
    """Describe current reference changes without modifying the saved card."""
    snapshots_by_id = {
        snapshot.get("reference_id"): snapshot
        for snapshot in card.get("reference_snapshots") or []
        if snapshot.get("reference_id")
    }
    updates = []
    for reference_id in card.get("reference_ids") or []:
        snapshot = snapshots_by_id.get(reference_id)
        record = records_by_id.get(reference_id)
        if not record:
            updates.append({
                "reference_id": reference_id,
                "status": "missing",
                "before": snapshot,
                "after": None,
                "changed_fields": ["fonte non disponibile"],
            })
        elif not snapshot:
            updates.append({
                "reference_id": reference_id,
                "status": "untracked",
                "before": None,
                "after": reference_snapshot_for_card(record, card.get("type", "custom")),
                "changed_fields": [],
            })
        elif reference_snapshot_changed(snapshot, record):
            updates.append({
                "reference_id": reference_id,
                "status": "updated",
                "before": snapshot,
                "after": reference_snapshot_for_card(record, card.get("type", "custom")),
                "changed_fields": reference_snapshot_change_fields(snapshot, record),
            })
    return updates


def remove_unlinked_reference_attributes(attributes: dict, reference_ids: list[str]) -> dict:
    """Keep manual entries while dropping list entries derived from removed records."""
    allowed_ids = set(reference_ids)
    reconciled = copy.deepcopy(attributes or {})
    for field in ("privilegi", "incantesimi", "equipaggiamento"):
        entries = reconciled.get(field)
        if isinstance(entries, list):
            reconciled[field] = [
                entry for entry in entries
                if not isinstance(entry, dict)
                or not entry.get("reference_id")
                or entry["reference_id"] in allowed_ids
            ]
    return reconciled
