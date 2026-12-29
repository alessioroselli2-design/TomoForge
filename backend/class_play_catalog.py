"""Small owner-scoped projections for class-rule play and the preview classroom."""
import re

PLAY_SPELL_NAMES = {"dardo incantato", "cura ferite", "benedizione", "marchio del cacciatore", "deflagrazione occulta", "sortilegio", "parola guaritrice", "guida", "dissolvi magie", "palla di fuoco", "scudo"}

from reference_library import normalize_reference_name, reference_is_trusted


def _source(record, edition):
    if record.get("review_status") != "verified" or not reference_is_trusted(record):
        return None
    attrs = record.get("attributes") or {}
    for ref in record.get("source_refs") or []:
        if not isinstance(ref, dict):
            continue
        direct = ref.get("ruleset") == edition and ref.get("source_status") == "active"
        weapon_table = (
            record.get("reference_type") == "weapon" and edition == "2014"
            and ref.get("edition") == edition
            and ref.get("source_role") == "owner_original_pdf_visual_checked"
            and ref.get("logical_source_id") == "phb_2014_it"
            and attrs.get("phb_2014_full_equipment_table_independent_qa_20261028", {}).get("weapon_cost_damage_type_checked") is True
        )
        artificer = (
            edition == "2014" and record.get("reference_type") == "class"
            and normalize_reference_name(record.get("name", "")) == "artefice"
            and ref.get("source_role") == "owner_library_visual_primary_class_rules"
            and isinstance(ref.get("physical_page_start"), int)
        )
        stars = (
            edition == "2014" and record.get("reference_type") == "subclass"
            and normalize_reference_name(record.get("name", "")) == "circolo delle stelle"
            and ref.get("language") == "it" and "TASHA" in str(ref.get("filename", "")).upper()
            and isinstance(ref.get("page"), int)
        )
        if direct or weapon_table or artificer or stars:
            return {"title": ref.get("source_title") or ("Calderone Omnicomprensivo di Tasha" if artificer or stars else "Manuale del Giocatore"),
                    "page": ref.get("page") or ref.get("page_start") or ref.get("physical_page_start"), "edition": edition}
    return None


def _progression(attrs):
    for key in ("riepilogo_progressione_per_livello", "riepilogo_privilegi_per_livello",
                "progressione_per_livello", "privilegi_per_livello", "progressione_privilegi", "progressione"):
        data = attrs.get(key)
        if isinstance(data, dict):
            result = []
            for level, value in data.items():
                if not str(level).isdigit() or not 1 <= int(level) <= 20:
                    continue
                label = "; ".join(v for v in value if isinstance(v, str)) if isinstance(value, list) else value
                if isinstance(label, str) and label.strip() and len(label) <= 400:
                    result.append({"level": int(level), "label": label})
            if result:
                return sorted(result, key=lambda row: row["level"])
        if isinstance(data, list):
            result = []
            for value in data:
                m = re.fullmatch(r"(\d{1,2})\s*[:°-]\s*(.{1,400})", value) if isinstance(value, str) else None
                if m and 1 <= int(m[1]) <= 20:
                    result.append({"level": int(m[1]), "label": m[2]})
            if result:
                return sorted(result, key=lambda row: row["level"])
    return []


def class_play_catalog(records, edition):
    classes, subclasses, weapons, spells = [], [], [], []
    for row in records:
        source = _source(row, edition)
        if not source:
            continue
        name, rid, kind = row.get("name"), row.get("id"), row.get("reference_type")
        if not isinstance(name, str) or not name or not isinstance(rid, str) or len(name) > 160:
            continue
        attrs = row.get("attributes") or {}
        if kind in ("class", "subclass"):
            progression = _progression(attrs)
            parent = attrs.get("classe_genitore") or attrs.get("classe")
            item = {"id": rid, "name": name, "source": source, "progression": progression}
            if kind == "class":
                classes.append(item)
            elif isinstance(parent, str):
                subclasses.append({**item, "parent": parent})
        elif kind == "spell":
            # Use only the independently indexed PHB source, not Spanish or
            # derived extraction copies of a spell. No card is created.
            if normalize_reference_name(name) not in PLAY_SPELL_NAMES or not any(
                ref.get("logical_source_id") == "phb_2014_it" and ref.get("source_status") == "active"
                for ref in row.get("source_refs") or [] if isinstance(ref, dict)
            ):
                continue
            fields = {k: attrs.get(k) for k in ("livello", "durata", "tempo_lancio", "concentrazione", "scuola")}
            if fields["livello"] is None or not fields["durata"] or not fields["tempo_lancio"]:
                continue
            spells.append({"id": "demo:" + rid, "type": "spell", "name": name, "attributes": fields, "source": source})
        elif kind == "weapon":
            category = attrs.get("categoria_arma")
            props = attrs.get("proprieta")
            if category not in ("semplice_mischia", "semplice_distanza", "guerra_mischia", "guerra_distanza") or not isinstance(props, str):
                continue
            # Imported table uses an explicit dash for no properties.
            norm = normalize_reference_name(props)
            words = set(norm.split())
            weapons.append({
                "id": rid, "name": name, "source": source, "category": category,
                "finesse": "accurata" in words, "thrown": "lancio" in words,
                "heavy": "pesante" in words, "twoHanded": "due mani" in norm,
                "properties": props,
            })
    return {"edition": edition, "classes": classes, "subclasses": subclasses,
            "weapons": sorted(weapons, key=lambda w: w["name"].casefold()), "spells": spells}
