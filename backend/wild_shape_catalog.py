"""Read-only projections of the owner's verified, edition-specific manuals."""
import re
from fractions import Fraction

from reference_library import normalize_reference_name, reference_is_trusted
from wild_attack_profiles import project_wild_attacks, project_wild_traits, project_wild_specials

BEAST_TYPES = ("Bestia", "bestia", "Bestia (Dinosauro)", "Bestia (Bestiame)")
ELEMENTAL_NAMES = ("elementale dell'acqua", "elementale dell'aria", "elementale dell acqua", "elementale dell aria", "elementale del fuoco", "elementale della terra")
ELEMENTAL_KEYS = {normalize_reference_name(name) for name in ELEMENTAL_NAMES}
# Canonical four MM 2014 records, crosschecked against the owner's verified
# resistance/immunity/vulnerability fields. These are mechanics, not prose.
_COMMON_ELEMENTAL_CONDITIONS = ["avvelenato", "indebolimento", "paralizzato", "pietrificato", "privo di sensi"]
_EXTRA_ELEMENTAL_CONDITIONS = ["afferrato", "prono", "trattenuto"]
_ELEMENTAL_DEFENSES = {
    "elementale dell acqua": (["acido"], ["veleno"], [], _EXTRA_ELEMENTAL_CONDITIONS),
    "elementale dell aria": (["fulmine", "tuono"], ["veleno"], [], _EXTRA_ELEMENTAL_CONDITIONS),
    "elementale del fuoco": ([], ["fuoco", "veleno"], [], _EXTRA_ELEMENTAL_CONDITIONS),
    "elementale della terra": ([], ["veleno"], ["tuono"], []),
}


def elemental_defenses(name):
    resistance, immunity, vulnerability, extra_conditions = _ELEMENTAL_DEFENSES[normalize_reference_name(name)]
    return {"resistance": resistance, "immunity": immunity, "vulnerability": vulnerability,
            "nonmagicalPhysicalResistance": True, "conditions": _COMMON_ELEMENTAL_CONDITIONS + extra_conditions}

FEATURE_NAMES = ("forma selvatica", "forme del circolo", "forma selvatica da combattimento", "forma selvatica elementale", "colpo primordiale")
STATS = ("for", "des", "cos", "int", "sag", "car")


def active_source(record, edition):
    if not reference_is_trusted(record) or record.get("review_status") != "verified":
        return None
    for ref in record.get("source_refs") or []:
        if isinstance(ref, dict) and ref.get("ruleset") == edition and ref.get("source_status") == "active":
            return {
                "title": ref.get("source_title") or ref.get("filename"),
                "page": ref.get("page") or ref.get("page_start"),
                "edition": edition,
            }
    return None


def wild_shape_rules(records, edition):
    # This interpreter supports the 2014 rules, not the revised 2024 mechanics.
    if edition != "2014":
        return None
    found = {}
    for row in records:
        source = active_source(row, edition)
        attrs = row.get("attributes") or {}
        name = normalize_reference_name(row.get("name", ""))
        if source and name in FEATURE_NAMES and row.get("reference_type") == "class_feature":
            if normalize_reference_name(attrs.get("parent_class", "")) not in ("", "druido"):
                continue
            if attrs.get("phb2014_druid_class_features_qa_20261028", {}).get("features_progression_mechanics_checked") is not True:
                continue
            found.setdefault(name, []).append((row, source))
    # Do not silently use one of two potentially conflicting rule records.
    base = found.get("forma selvatica", [])
    if len(base) != 1:
        return None
    row, source = base[0]
    attrs = row["attributes"]
    limits = attrs.get("limiti_forma_selvatica")
    if not isinstance(limits, list) or not limits or attrs.get("utilizzi_per_riposo") != 2:
        return None
    try:
        cleaned = []
        for limit in limits:
            level, cr = limit["livello"], Fraction(str(limit["gs_max"]))
            if type(level) is not int or not 2 <= level <= 20 or not 0 <= cr <= 30:
                return None
            if type(limit["volo"]) is not bool or type(limit["nuoto"]) is not bool:
                return None
            cleaned.append({"level": level, "maxCr": float(cr), "flight": limit["volo"], "swim": limit["nuoto"]})
        cleaned.sort(key=lambda lim: lim["level"])
        if cleaned[0]["level"] != 2 or len({lim["level"] for lim in cleaned}) != len(cleaned):
            return None
    except (KeyError, TypeError, ValueError, ZeroDivisionError):
        return None
    rule = {"source": source, "limits": cleaned, "uses": attrs["utilizzi_per_riposo"], "moon": None}
    moon, combat = found.get("forme del circolo", []), found.get("forma selvatica da combattimento", [])
    if len(moon) == len(combat) == 1:
        mr, ms = moon[0]
        cr, cs = combat[0]
        # The imported Moon feature has a verified textual rule, not a table.
        # Interpret only the known, verified mechanic; otherwise fail closed.
        desc = str(mr.get("description") or "").lower()
        combat_desc = str(cr.get("description") or "").lower()
        if (re.search(r"gs\s+1\b", desc) and re.search(r"dal\s+6", desc)
                and "un terzo" in desc and "arrotondato per difetto" in desc
                and "azione bonus" in combat_desc):
            rule["moon"] = {"source": ms, "combatSource": cs, "initialMax": 1, "scalingFrom": 6, "divisor": 3}
            if "slot" in combat_desc and re.search(r"\b1\s*d\s*8\b", combat_desc):
                rule["moon"]["healing"] = {"source": cs, "dicePerSlot": 1, "sides": 8, "action": "bonus"}
            primal = found.get("colpo primordiale", [])
            if len(primal) == 1:
                pr, ps = primal[0]
                text = str(pr.get("description") or "").lower()
                if "magici" in text and "resistenz" in text and "immunit" in text:
                    rule["moon"]["primalStrike"] = {"source": ps, "level": 6}
            elemental = found.get("forma selvatica elementale", [])
            if len(elemental) == 1:
                er, es = elemental[0]
                text = str(er.get("description") or "").lower()
                if "due utilizzi" in text and all(k in text for k in ("aria", "acqua", "terra", "fuoco")):
                    rule["moon"]["elemental"] = {"source": es, "level": 10, "cost": 2}
    return rule


def _leading_int(value):
    match = re.match(r"^\s*(\d+)(?:\s*\(|\s*$)", str(value))
    return int(match.group(1)) if match else None


def wild_shape_catalog(records, edition):
    output = []
    for row in records:
        attrs = row.get("attributes") or {}
        source = active_source(row, edition)
        kind = attrs.get("tipo_creatura")
        elemental = kind == "Elementale" and normalize_reference_name(row.get("name", "")) in ELEMENTAL_KEYS and any(
            ref.get("logical_source_id") == "mm_2014_it" and ref.get("source_status") == "active"
            for ref in row.get("source_refs") or [] if isinstance(ref, dict)
        )
        if not source or row.get("reference_type") != "monster" or kind not in BEAST_TYPES and not elemental:
            continue
        try:
            # Unknown or partially imported movement is not treated as walking.
            speed = attrs["velocita"]
            text = str(speed).strip().lower()
            parts = [p.strip() for p in re.split(r",\s+(?=[a-z])|;", text)]
            if not parts or any(not re.fullmatch(r"(?:(?:volare|nuotare|scalare|scavare)\s+)?\d+(?:[,.]\d+)?\s*m(?:\s*\(fluttuare\))?", p) for p in parts):
                continue
            cr_match = re.fullmatch(r"\s*(\d+(?:/\d+)?)(?:\s*\([^)]*\))?\s*", str(attrs["grado_sfida"]))
            if not cr_match:
                continue
            cr = float(Fraction(cr_match.group(1)))
            if elemental and cr != 5:
                continue
            scores = {key: int(attrs["caratteristiche"][key]) for key in STATS}
            hp, ac = _leading_int(attrs["punti_ferita"]), _leading_int(attrs["classe_armatura"])
            if not hp or not ac or hp > 9999 or ac > 99 or not 0 <= cr <= 30 or any(not 1 <= v <= 30 for v in scores.values()):
                continue
            name, rid = str(row["name"]), str(row["id"])
            if not name or len(name) > 100 or not rid:
                continue
        except (KeyError, ValueError, TypeError, ZeroDivisionError):
            continue
        output.append({
            "id": rid, "name": name, "source": source, "cr": cr, "crLabel": cr_match.group(1),
            "speed": speed, "flight": "volare" in text, "swim": "nuotare" in text,
            "hp": hp, "ac": ac, "scores": scores,
            **({"formKind": "elemental", "defenses": elemental_defenses(name)} if elemental else {}),
            "size": attrs.get("taglia"), "actions": attrs.get("azioni") or [],
            "attackProfiles": project_wild_attacks(attrs.get("azioni"), scores, cr) if any(
                ref.get("ruleset") == edition and ref.get("source_status") == "active" and ref.get("source_text_scope") != "heading_only"
                for ref in row.get("source_refs") or [] if isinstance(ref, dict)
            ) else {"attacks": [], "multiattack": None},
            "traits": attrs.get("tratti") or [], "senses": attrs.get("sensi"),
            "specialProfiles": project_wild_specials(name, attrs.get("azioni")) if any(
                ref.get("ruleset") == edition and ref.get("source_status") == "active" and ref.get("source_text_scope") != "heading_only"
                for ref in row.get("source_refs") or [] if isinstance(ref, dict)
            ) else [],
            "combatTraits": project_wild_traits(attrs.get("tratti")) if any(
                ref.get("ruleset") == edition and ref.get("source_status") == "active" and ref.get("source_text_scope") != "heading_only"
                for ref in row.get("source_refs") or [] if isinstance(ref, dict)
            ) else {"packTactics": False, "acuteSenses": []},
            "skills": attrs.get("abilita"), "saves": attrs.get("tiri_salvezza"),
        })
    return sorted(output, key=lambda row: (row["name"].casefold(), row["id"]))
