"""Read-only projections of the owner's verified, edition-specific manuals."""
import re
from fractions import Fraction

from reference_library import normalize_reference_name, reference_is_trusted

BEAST_TYPES = ("Bestia", "bestia", "Bestia (Dinosauro)", "Bestia (Bestiame)")
FEATURE_NAMES = ("forma selvatica", "forme del circolo", "forma selvatica da combattimento")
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
    return rule


def _leading_int(value):
    match = re.match(r"^\s*(\d+)(?:\s*\(|\s*$)", str(value))
    return int(match.group(1)) if match else None


def wild_shape_catalog(records, edition):
    output = []
    for row in records:
        attrs = row.get("attributes") or {}
        source = active_source(row, edition)
        if not source or row.get("reference_type") != "monster" or attrs.get("tipo_creatura") not in BEAST_TYPES:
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
            "size": attrs.get("taglia"), "actions": attrs.get("azioni") or [],
            "traits": attrs.get("tratti") or [], "senses": attrs.get("sensi"),
            "skills": attrs.get("abilita"), "saves": attrs.get("tiri_salvezza"),
        })
    return sorted(output, key=lambda row: (row["name"].casefold(), row["id"]))
