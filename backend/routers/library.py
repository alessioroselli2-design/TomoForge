import uuid
import asyncio
import logging
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from reference_library import (
    REFERENCE_TYPES,
    compact_text,
    normalize_reference_name,
    reference_is_trusted,
    reference_review_state,
    reference_review_reason,
    reference_is_source_only,
    reference_to_card_payload,
    subclass_card_payload,
)

from reference_evolutions import evolution_projection
from wild_shape_catalog import wild_shape_rules, wild_shape_catalog, BEAST_TYPES, FEATURE_NAMES, ELEMENTAL_NAMES
from summon_catalog import summon_catalog, SUMMON_TYPES
from strixhaven_mascot_catalog import strixhaven_mascot_catalog, STRIXHAVEN_MASCOT_IDS
from ranger_companion_catalog import ranger_companion_catalog
from class_play_catalog import class_play_catalog, PLAY_SPELL_NAMES, INFUSION_RULES, REPLICA_TABLES, subclass_spell_cards, base_spell_access, class_spell_list_coverage, spirit_session_spell_cards, invocation_spell_cards, primal_awareness_spell_cards, ARTIFICER_TIER_NAMES, RUNE_CARVER_SPELLS, PLANAR_FEAT_SPELLS, dragonlance_feat_spell_cards, STRIXHAVEN_FEAT_SPELLS, REMAINING_MAGIC_SPELLS
from srd_2014_spell_classes import SRD_ATTRIBUTION
from core.auth import get_current_user, require_premium
from core.db import get_db, SupabaseDatabase
from schemas.library import (
    ManualPreloadInput, ReferenceImportInput, ReferenceImportResult, ReferenceReviewInput,
)
from schemas.users import User
import services.library as _lib_svc
from services.library import (
    import_private_reference_manuals,
    manual_coverage_report,
    manual_import_progress,
    manual_source_language,
    manual_source_metadata,
    private_manual_import_jobs,
    private_reference_records,
    reference_review_details,
    reference_summary,
    retry_private_reference_translation,
)
from services.preload import (
    ensure_manual_preload_jobs,
    manual_preload_summary,
    start_manual_preload_worker,
)
from core.config import utc_now

router = APIRouter()
logger = logging.getLogger("tomeforge")


@router.get("/library/manuals")
async def private_library_manuals(user: User = Depends(require_premium), db: SupabaseDatabase = Depends(get_db)):
    """Return local import metadata only, never the manual files or page text."""
    records = await private_reference_records(user.user_id, db=db, readiness_only=True)
    jobs_by_filename = {
        job.get("filename"): job
        for job in await private_manual_import_jobs(user.user_id, db=db)
        if job.get("filename")
    }
    manuals = []
    for filename, path in _lib_svc.available_reference_manuals().items():
        source_records = [
            record for record in records
            if any(ref.get("filename") == filename for ref in record.get("source_refs", []))
        ]
        page_count = _lib_svc.manual_page_count(path)
        progress = manual_import_progress(filename, records, page_count)
        manuals.append({
            "filename": filename,
            "title": manual_source_metadata(filename)["title"],
            "source_language": manual_source_language(filename),
            "native_text": manual_source_metadata(filename)["native_text"],
            "page_count": page_count,
            "imported_records": len(source_records),
            "requires_ocr": _lib_svc.manual_requires_ocr(filename),
            "job": manual_preload_summary(jobs_by_filename.get(filename), page_count),
            **progress,
        })
    return {"manuals": manuals}


@router.post("/library/preload")
async def start_private_library_preload(
    body: ManualPreloadInput = ManualPreloadInput(),
    user: User = Depends(require_premium),
    db: SupabaseDatabase = Depends(get_db),
):
    """Start or resume automatic indexing without exposing or uploading PDFs."""
    try:
        await ensure_manual_preload_jobs(user.user_id, body, db=db)
        start_manual_preload_worker(user.user_id, db=db)
        return await private_library_manuals(user, db=db)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Automatic manual preload could not be started")
        raise HTTPException(status_code=502, detail="Impossibile avviare l'indicizzazione automatica") from exc


@router.get("/library/coverage")
async def private_library_coverage(user: User = Depends(require_premium), db: SupabaseDatabase = Depends(get_db)):
    """Report record readiness by supplied manual and applicable category."""
    records = await private_reference_records(user.user_id, db=db, readiness_only=True)
    manuals = manual_coverage_report(records)
    translation_pending = sum(
        1 for record in records
        if record.get("translation_status") == "failed"
        and record.get("translation_error") in {"provider_rate_limited", "provider_rate_limited_exhausted"}
        and not reference_is_trusted(record)
    )
    totals = {
        "valid": sum(category["valid"] for manual in manuals for category in manual["categories"]),
        "to_review": sum(category["to_review"] for manual in manuals for category in manual["categories"]),
        "missing": sum(category["missing"] for manual in manuals for category in manual["categories"]),
        "translation_pending": translation_pending,
    }
    return {"manuals": manuals, "totals": totals}


@router.get("/library")
async def search_private_library(
    q: str = Query("", max_length=120),
    types: str = Query("", max_length=200),
    parent_class: str = Query("", max_length=120),
    parent_subclass: str = Query("", max_length=160),
    level: str = Query("", max_length=12),
    review_only: bool = False,
    include_unverified: bool = False,
    source_filename: str = Query("", max_length=300),
    limit: Annotated[int, Query(ge=1, le=8000)] = 40,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    from reference_library import search_reference_records
    source_filename = source_filename if isinstance(source_filename, str) else ""
    parent_class = parent_class if isinstance(parent_class, str) else ""
    parent_subclass = parent_subclass if isinstance(parent_subclass, str) else ""
    level = level if isinstance(level, str) else ""
    requested_types = {value.strip() for value in types.split(",") if value.strip()}
    if requested_types - set(REFERENCE_TYPES):
        raise HTTPException(status_code=400, detail="Tipo di contenuto non valido")
    if source_filename and source_filename not in _lib_svc.available_reference_manuals():
        raise HTTPException(status_code=400, detail="Manuale non disponibile nella biblioteca privata")
    # Ordinary typing searches run inside Postgres, rather than transferring
    # thousands of full-text/OCR records on every keypress. The endpoint still
    # ranks and checks provenance in Python on the small matching result set.
    from core.config import MOCK_DATA
    if (
        not MOCK_DATA
        and hasattr(db, "client")
        and len(q.strip()) >= 2
        and not review_only
        and not source_filename
        and not parent_class
        and not parent_subclass
        and not level
        and limit <= 40
    ):
        needle = normalize_reference_name(q).replace("%", "").replace("_", "").strip()
        if needle:
            statement = (
                db.client.table("private_reference_records")
                .select("*")
                .eq("user_id", user.user_id)
                .ilike("normalized_name", f"%{needle}%")
            )
            if requested_types:
                statement = statement.in_("reference_type", sorted(requested_types))
            result = statement.order("normalized_name").limit(300).execute()
            records = result.data or []
        else:
            records = []
    else:
        # Admin review/manual coverage intentionally retains full paging.
        records = await private_reference_records(
            user.user_id,
            db=db,
            reference_types=requested_types or None,
        )
    if requested_types:
        records = [record for record in records if record.get("reference_type") in requested_types]
    if source_filename:
        records = [
            record for record in records
            if any(ref.get("filename") == source_filename for ref in record.get("source_refs", []))
        ]
    if review_only:
        records = [record for record in records if reference_review_state(record) == "review"]
    records = search_reference_records(
        records,
        q,
        parent_class=parent_class,
        parent_subclass=parent_subclass,
        level=level,
        limit=limit,
    )
    excluded_unverified = sum(not reference_is_trusted(record) for record in records)
    if not include_unverified:
        records = [record for record in records if reference_is_trusted(record)]
    summaries = [reference_summary(record) for record in records]
    if summaries:
        return {
            "status": "sourced",
            "records": summaries,
            "excluded_unverified": excluded_unverified,
        }
    return {
        "status": "unavailable",
        "records": [],
        "excluded_unverified": excluded_unverified,
        "message": "Il contenuto richiesto non è disponibile come fonte verificata nella tua biblioteca.",
    }


@router.post("/library/import", response_model=ReferenceImportResult)
async def import_private_library(body: ReferenceImportInput, user: User = Depends(require_premium), db: SupabaseDatabase = Depends(get_db)):
    """Per-account, resumable import. OCR is explicit because it calls OpenAI."""
    try:
        return await import_private_reference_manuals(user.user_id, body, db=db)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Private manual import failed")
        raise HTTPException(status_code=502, detail="Importazione della biblioteca privata non riuscita") from exc



@router.get("/library/class-preview-records")
async def read_only_class_preview_records(
    response: Response,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Authenticated, read-only source values for the 13 Class card previews.
    This endpoint never calls /apply, changes review state, or writes Supabase.
    """
    response.headers["Cache-Control"] = "private, no-store"
    records = await private_reference_records(
        user.user_id, db=db, reference_types={"class"}
    )
    classes = []
    for record in records:
        if record.get("reference_type") != "class":
            continue
        if not reference_is_trusted(record):
            continue
        attrs = reference_to_card_payload(record)["attributes"]
        # Preserve existing presentation fields and verified text, not raw OCR
        # source pages or the imported manual itself.
        desc = record.get("description") or record.get("full_text") or ""
        classes.append({
            "id": record["id"],
            "name": record.get("name") or "",
            "type": "class",
            "description": str(desc)[:9000],
            "attributes": attrs,
            "review_status": record.get("review_status") or "verified",
        })
    return {"status": "sourced", "records": classes}


@router.get("/library/wild-shape-options")
async def read_only_wild_shape_options(
    response: Response,
    edition: str = Query("2014", pattern="^(2014|2024)$"),
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Owner-scoped structured manual data; no imports, credits or mutations."""
    response.headers["Cache-Control"] = "private, no-store"
    references = await private_reference_records(
        user.user_id, db=db, reference_types={"class_feature"},
        normalized_names=set(FEATURE_NAMES),
    )
    rules = wild_shape_rules(references, edition)
    if rules is None:
        return {"edition": edition, "rules": None, "records": []}
    # These are the creature types indexed by the Italian private catalogue.
    groups = await asyncio.gather(*(
        private_reference_records(
            user.user_id, db=db, reference_types={"monster"},
            attribute_equals=("tipo_creatura", creature_type),
        )
        for creature_type in BEAST_TYPES
    ))
    if (rules.get("moon") or {}).get("elemental"):
        groups.append(await private_reference_records(
            user.user_id, db=db, reference_types={"monster"},
            normalized_names=set(ELEMENTAL_NAMES),
        ))
    return {
        "edition": edition, "rules": rules,
        "records": wild_shape_catalog((row for group in groups for row in group), edition),
    }


@router.get("/library/class-play-catalog")
async def read_only_class_play_catalog(
    response: Response,
    edition: str = Query("2014", pattern="^(2014|2024)$"),
    demo: bool = False,
    artificer: bool = False,
    summons: bool = False,
    companions: bool = False,
    progression_only: bool = False,
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Verified structured progressions, weapon and infusion properties, not PDF text."""
    response.headers["Cache-Control"] = "private, no-store"
    if progression_only:
        # Printing the character sheet only needs exact class/subclass tables.
        # Avoid downloading spells, equipment, powers or unrelated private data.
        records = await private_reference_records(
            user.user_id, db=db, reference_types={"class", "subclass"}, play_metadata_only=True,
        )
        catalog = class_play_catalog(records, edition)
        return {key: catalog[key] for key in ("edition", "classes", "subclasses")}
    references = await private_reference_records(
        user.user_id, db=db, reference_types={"class", "subclass", "weapon", "armor", "shield", "tool"} if edition == "2014" else {"class", "subclass", "weapon", "armor", "shield"} if demo or artificer else {"class", "subclass", "weapon"},
    )
    spells = await private_reference_records(
        user.user_id, db=db, reference_types={"spell"}, normalized_names=PLAY_SPELL_NAMES,
    ) if demo else []
    infusion_records = await private_reference_records(user.user_id, db=db, reference_types={"class_feature", "other"}, normalized_names=set(INFUSION_RULES) | REPLICA_TABLES) if edition == "2014" and (demo or artificer) else []
    mechanics = await private_reference_records(
        user.user_id, db=db, reference_types={"feat", "class_feature"}, play_metadata_only=True,
    )
    # Only for the Artificer view: owner-scoped metadata, filtered to common
    # magical items in the original library. No descriptive text is loaded.
    common_items = []
    if edition == "2014" and (demo or artificer):
        common_groups = await asyncio.gather(*(private_reference_records(
            user.user_id, db=db, reference_types={"magic_item"}, attribute_in=(key, {"comune", "Comune", "common", "Common"}), play_metadata_only=True,
        ) for key in ("rarita", "rarity")))
        common_items = [r for group in common_groups for r in group]
    catalog = class_play_catalog([*references, *spells, *infusion_records, *mechanics, *common_items], edition)
    # Owner-scoped, metadata only: no spell prose, new cards or credit use.
    spell_rows = await private_reference_records(
        user.user_id, db=db, reference_types={"spell"}, play_metadata_only=True,
    ) if edition == "2014" else []
    art_tables = await private_reference_records(
        user.user_id, db=db, reference_types={"other"}, normalized_names=set(ARTIFICER_TIER_NAMES), play_metadata_only=True,
    ) if edition == "2014" else []
    optional_tables = await private_reference_records(
        user.user_id, db=db, reference_types={"other"}, normalized_names={"lista incantesimi aggiuntivi del warlock"}, play_metadata_only=True,
    ) if edition == "2014" else []
    optional_sources = [*mechanics, *optional_tables]
    catalog["baseSpellAccess"] = base_spell_access(spell_rows, edition, art_tables, optional_sources, references)
    catalog["baseSpells"] = subclass_spell_cards(spell_rows, catalog["baseSpellAccess"], edition)
    catalog["classSpellListCoverage"] = class_spell_list_coverage(references, optional_sources, catalog["baseSpellAccess"], catalog["baseSpells"], edition, artificer_tables=art_tables, xgte_spell_records=spell_rows)
    # Missing list headings are source-reviewed read-only projections, not
    # private database records and never separate generated cards.
    existing_features = {r["id"] for r in catalog["featureInventory"]}
    parents = {"cleric": "Chierico", "druid": "Druido", "paladin": "Paladino"}
    for row in catalog["classSpellListCoverage"]:
        if row["kind"] == "optional" and row.get("id", "").startswith("manual-rule:") and row["id"] not in existing_features and row["classId"] in parents:
            catalog["featureInventory"].append({"id": row["id"], "name": row["name"], "source": row["source"],
                                                "parent": parents[row["classId"]], "subclass": "", "level": row["unlock"], "referenceOnly": True})
    # Project independent grants only if the corresponding verified feat
    # exists. A user with Strixhaven or Eberron but without Bigby must still
    # receive the corresponding gameplay data.
    feat_names = {normalize_reference_name(row["name"]) for row in catalog["feats"]}
    if feat_names & {"cartomante", "cartomancer", "marchio del drago aberrante", "aberrant dragonmark"}:
        catalog["remainingMagicSpells"] = subclass_spell_cards(spell_rows, [{"name": name, "spellLevel": tier} for name, tier in REMAINING_MAGIC_SPELLS], edition)
    if feat_names & {"iniziato di strixhaven", "strixhaven initiate", "mascotte di strixhaven", "strixhaven mascot"}:
        catalog["strixhavenFeatSpells"] = subclass_spell_cards(spell_rows, [{"name": name, "spellLevel": tier} for name, tier in STRIXHAVEN_FEAT_SPELLS], edition)
        if feat_names & {"mascotte di strixhaven", "strixhaven mascot"}:
            mascots = await private_reference_records(user.user_id, db=db, reference_types={"monster"}, reference_ids=STRIXHAVEN_MASCOT_IDS, play_metadata_only=True)
            catalog["strixhavenMascots"] = strixhaven_mascot_catalog(mascots, edition)
    if feat_names & {"iniziato dell alta stregoneria", "initiate of high sorcery", "adepto delle vesti nere", "adept of the black robes", "adepto delle vesti rosse", "adept of the red robes", "adepto delle vesti bianche", "adept of the white robes", "prescelto divino", "divinely favored"}:
        catalog["dragonlanceFeatSpells"] = dragonlance_feat_spell_cards(spell_rows, edition)
    if feat_names & {"discendente dei piani esterni", "scion of the outer planes", "emissario delle terre esterne", "outlands envoy"}:
        catalog["planarFeatSpells"] = subclass_spell_cards(spell_rows, [{"name": name, "spellLevel": level} for name, level in PLANAR_FEAT_SPELLS], edition)
    if feat_names & {"forgiarune", "rune carver", "rune shaper"}:
        catalog["runeCarverSpells"] = subclass_spell_cards(spell_rows, [{"name": name, "spellLevel": 1} for name in RUNE_CARVER_SPELLS], edition)
    catalog["subclassSpells"] = subclass_spell_cards(spell_rows, catalog["spellAccess"], edition)
    catalog["subclassSpells"] += primal_awareness_spell_cards(spell_rows, [*catalog["baseSpells"], *catalog["subclassSpells"]], mechanics, edition)
    catalog["spiritSessionSpells"] = spirit_session_spell_cards(spell_rows, [*catalog["baseSpells"], *catalog["subclassSpells"]], edition)
    catalog["invocationSpells"] = invocation_spell_cards(spell_rows, [*catalog["baseSpells"], *catalog["subclassSpells"], *catalog["spiritSessionSpells"]], edition) if catalog["invocations"] else []
    if edition == "2014" and (summons or companions):
        groups = await asyncio.gather(*(private_reference_records(
            user.user_id, db=db, reference_types={"monster"}, attribute_equals=("tipo_creatura", typ), play_metadata_only=True,
        ) for typ in (SUMMON_TYPES if summons else BEAST_TYPES)))
        creatures = [row for group in groups for row in group]
        if summons:
            catalog["summonCreatures"] = summon_catalog(creatures, edition)
        if companions:
            catalog["beastCompanions"] = ranger_companion_catalog(creatures, edition)
    if edition == "2014":
        catalog["spellRulesSource"] = {"title": "SRD 5.1", "url": "https://media.wizards.com/2023/downloads/dnd/SRD_CC_v5.1_IT.pdf", "attribution": SRD_ATTRIBUTION}
    return catalog


@router.get("/library/{reference_id}")
async def get_private_reference(reference_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    record = await db.private_reference_records.find_one({"id": reference_id, "user_id": user.user_id})
    if not record:
        raise HTTPException(status_code=404, detail="Contenuto non trovato nella tua biblioteca privata")
    return reference_summary(record)


@router.get("/library/{reference_id}/evolutions")
async def get_reference_evolutions(reference_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    """Read the explicit progression of a verified, owner-supplied manual record."""
    record = await db.private_reference_records.find_one({"id": reference_id, "user_id": user.user_id})
    if not record:
        raise HTTPException(status_code=404, detail="Contenuto non trovato nella tua biblioteca privata")
    if not reference_is_trusted(record):
        return {"progression": None}
    return {"progression": evolution_projection(record)}


@router.get("/library/{reference_id}/review")
async def get_private_reference_review(
    reference_id: str,
    user: User = Depends(require_premium),
    db: SupabaseDatabase = Depends(get_db),
):
    record = await db.private_reference_records.find_one({"id": reference_id, "user_id": user.user_id})
    if not record:
        raise HTTPException(status_code=404, detail="Contenuto non trovato nella tua biblioteca privata")
    return await reference_review_details(record, db=db)


@router.post("/library/{reference_id}/apply")
async def apply_private_reference(reference_id: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    record = await db.private_reference_records.find_one({"id": reference_id, "user_id": user.user_id})
    if not record:
        raise HTTPException(status_code=404, detail="Contenuto non trovato nella tua biblioteca privata")
    if not reference_is_trusted(record):
        raise HTTPException(
            status_code=409,
            detail=(reference_review_reason(record) if reference_is_source_only(record)
                    else "Questo contenuto è da verificare e non può essere usato come dato certo."),
        )
    if record.get("reference_type") == "subclass":
        classes = await private_reference_records(user.user_id, db=db, reference_types={"class"})
        return {**subclass_card_payload(record, classes), "reference_id": record["id"]}
    payload = {**reference_to_card_payload(record), "reference_id": record["id"]}
    if record.get("reference_type") in {"race", "subrace"}:
        from class_play_catalog import _source
        payload["movement_base_2014"] = bool(_source(record, "2014"))
    return payload


@router.post("/library/{reference_id}/translation-retry")
async def retry_private_reference_translation_endpoint(
    reference_id: str,
    user: User = Depends(require_premium),
    db: SupabaseDatabase = Depends(get_db),
):
    return reference_summary(await retry_private_reference_translation(user.user_id, reference_id, db=db))


@router.patch("/library/{reference_id}/review")
async def review_private_reference(
    reference_id: str,
    body: ReferenceReviewInput,
    user: User = Depends(require_premium),
    db: SupabaseDatabase = Depends(get_db),
):
    record = await db.private_reference_records.find_one({"id": reference_id, "user_id": user.user_id})
    if not record:
        raise HTTPException(status_code=404, detail="Contenuto non trovato nella tua biblioteca privata")
    review_notes = body.review_notes.strip()
    update_fields: dict = {
        "review_status": body.review_status,
        "review_notes": review_notes,
        "updated_at": utc_now(),
    }
    corrections: dict = {}
    requested_name = body.name if body.name is not None else body.corrected_name
    requested_description = body.description if body.description is not None else body.corrected_description
    requested_full_text = body.full_text if body.full_text is not None else body.corrected_full_text
    requested_attributes = body.attributes if body.attributes is not None else body.corrected_attributes
    if requested_name is not None:
        name = requested_name.strip()
        if not name:
            raise HTTPException(status_code=422, detail="Il nome del contenuto non può essere vuoto")
        update_fields["name"] = name
        update_fields["normalized_name"] = normalize_reference_name(name)
        corrections["name"] = name
    if requested_description is not None:
        update_fields["description"] = compact_text(requested_description, maximum=12000)
        corrections["description"] = update_fields["description"]
    if requested_full_text is not None:
        update_fields["full_text"] = requested_full_text.strip()
        corrections["full_text"] = update_fields["full_text"]
    if requested_attributes is not None:
        update_fields["attributes"] = requested_attributes
        corrections["attributes"] = requested_attributes
    if corrections or body.review_status == "verified":
        update_fields["review_corrections"] = corrections

    effective_name = update_fields.get("name", record.get("name", "")).strip()
    effective_full_text = update_fields.get("full_text", record.get("full_text", "")).strip()
    if body.review_status == "verified" and (not effective_name or not effective_full_text):
        raise HTTPException(
            status_code=422,
            detail="Per verificare il contenuto servono un nome e un testo completo corretti",
        )
    review_entry = {
        "id": f"review_{uuid.uuid4().hex}",
        "reference_id": record["id"],
        "user_id": user.user_id,
        "reviewer_id": user.user_id,
        "reviewer_name": user.name,
        "reviewer_email": user.email,
        "reviewed_at": utc_now(),
        "review_status": body.review_status,
        "review_notes": review_notes,
    }
    history_collection = getattr(db, "private_reference_review_history", None)
    if history_collection is None:
        raise HTTPException(status_code=503, detail="Cronologia revisioni non disponibile: applica prima la migrazione SQL")
    try:
        await history_collection.insert_one(review_entry)
    except Exception as exc:
        if "private_reference_review_history" in str(exc):
            raise HTTPException(
                status_code=503,
                detail="Cronologia revisioni non disponibile: applica prima la migrazione SQL",
            ) from exc
        raise
    try:
        if body.review_status == "verified":
            update_fields["translation_error"] = ""
        result = await db.private_reference_records.update_one(
            {"id": reference_id, "user_id": user.user_id},
            {"$set": update_fields},
        )
        if getattr(result, "matched_count", 0) != 1:
            raise RuntimeError("Il record non è più disponibile per la revisione")
    except Exception:
        # Keep the append-only trail consistent if the state update could not
        # be applied. The service role owns both rows and can compensate safely.
        await history_collection.delete_one({
            "id": review_entry["id"],
            "reference_id": reference_id,
            "user_id": user.user_id,
        })
        raise
    updated = await db.private_reference_records.find_one({"id": reference_id, "user_id": user.user_id})
    fallback = {**record, **update_fields}
    return {"ok": True, **await reference_review_details(updated or fallback, db=db)}



