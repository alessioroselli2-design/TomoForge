"""Conservative 2014 single-class casting defaults, never overwrite play state.

Progression: D&D Basic Rules (2014), Classes / Multiclass Spellcaster table.
https://www.dndbeyond.com/sources/dnd/basic-rules-2014/classes
Only use when the saved class has an explicitly identified 2014 rules source.
"""
import re

from reference_library import normalize_reference_name

FULL = {
    "bardo": ("car", "Carisma"), "bard": ("car", "Carisma"),
    "chierico": ("sag", "Saggezza"), "cleric": ("sag", "Saggezza"),
    "druido": ("sag", "Saggezza"), "druid": ("sag", "Saggezza"),
    "stregone": ("car", "Carisma"), "sorcerer": ("car", "Carisma"),
    "mago": ("int", "Intelligenza"), "wizard": ("int", "Intelligenza"),
}
HALF = {
    "paladino": ("car", "Carisma"), "paladin": ("car", "Carisma"),
    "ranger": ("sag", "Saggezza"), "esploratore": ("sag", "Saggezza"),
}
PACT = {"warlock": ("car", "Carisma")}
FULL_SLOTS = (
    (2,), (3,), (4, 2), (4, 3), (4, 3, 2), (4, 3, 3),
    (4, 3, 3, 1), (4, 3, 3, 2), (4, 3, 3, 3, 1), (4, 3, 3, 3, 2),
    (4, 3, 3, 3, 2, 1), (4, 3, 3, 3, 2, 1), (4, 3, 3, 3, 2, 1, 1),
    (4, 3, 3, 3, 2, 1, 1), (4, 3, 3, 3, 2, 1, 1, 1),
    (4, 3, 3, 3, 2, 1, 1, 1), (4, 3, 3, 3, 2, 1, 1, 1, 1),
    (4, 3, 3, 3, 3, 1, 1, 1, 1), (4, 3, 3, 3, 3, 2, 1, 1, 1),
    (4, 3, 3, 3, 3, 2, 2, 1, 1),
)
HALF_SLOTS = (
    (), (2,), (3,), (3,), (4, 2), (4, 2), (4, 3), (4, 3),
    (4, 3, 2), (4, 3, 2), (4, 3, 3), (4, 3, 3),
    (4, 3, 3, 1), (4, 3, 3, 1), (4, 3, 3, 2), (4, 3, 3, 2),
    (4, 3, 3, 3, 1), (4, 3, 3, 3, 1), (4, 3, 3, 3, 2), (4, 3, 3, 3, 2),
)


def integer(value, minimum=1, maximum=20):
    raw = str(value if value is not None else "").strip()
    if not re.fullmatch(r"\+?\d+", raw):
        return None
    number = int(raw)
    return number if minimum <= number <= maximum else None


def is_2014(record):
    attrs = record.get("attributes") or {}
    rules = {str(ref.get("ruleset", "")).strip() for ref in record.get("source_refs") or [] if isinstance(ref, dict)}
    rules.discard("")
    if rules and rules != {"2014"}:
        return False
    return rules == {"2014"} or str(attrs.get("regolamento", "")).strip() == "D&D 5e 2014"


def casting_defaults(attributes, record):
    """Return suggestions only; caller fills missing values after user confirms."""
    if not is_2014(record) or any(attributes.get(key) for key in ("multiclasse", "multiclass", "classi_multiple", "livelli_classi")):
        return {}
    key = normalize_reference_name(str(attributes.get("classe") or ""))
    if key != normalize_reference_name(str(record.get("name") or "")):
        return {}
    level = integer(attributes.get("livello"))
    if level is None:
        return {}
    proficiency = 2 + (level - 1) // 4
    result = {"bonus_competenza": f"+{proficiency}"}
    ability = FULL.get(key) or HALF.get(key) or PACT.get(key)
    if not ability or (key in HALF and level == 1):
        return result
    ability_key, ability_name = ability
    if key in PACT:
        pact_level = min(5, (level + 1) // 2)
        pact_count = 1 if level == 1 else 2 if level < 11 else 3 if level < 17 else 4
        slots = [{"livello": pact_level, "totale": pact_count, "usati": 0, "recupero": "breve"}]
    else:
        progression = (FULL_SLOTS if key in FULL else HALF_SLOTS)[level - 1]
        slots = [{"livello": i + 1, "totale": total, "usati": 0, "recupero": "lungo"} for i, total in enumerate(progression)]
    result["slot_incantesimi"] = slots
    result["caratteristica_incantatore"] = ability_name
    # Respect explicit overrides; never assume a score or replace a manual CD.
    explicit_ability = normalize_reference_name(str(attributes.get("caratteristica_incantatore") or ""))
    if explicit_ability and explicit_ability not in {ability_key, normalize_reference_name(ability_name)}:
        return result
    score = integer(attributes.get(ability_key), 1, 30)
    raw_prof = attributes.get("bonus_competenza")
    prof = proficiency if raw_prof is None or str(raw_prof).strip() == "" else integer(raw_prof, 0, 20)
    if score is not None and prof is not None:
        mod = (score - 10) // 2
        result.update({
            "modificatore_incantatore": f"{mod:+d}",
            "bonus_attacco_incantesimi": f"{prof + mod:+d}",
            "cd_incantesimi": str(8 + prof + mod),
        })
    return result


def feature_parent(record, keys):
    attrs = record.get("attributes") or {}
    for key in keys:
        value = attrs.get(key) or record.get(key)
        if isinstance(value, str) and value.strip():
            return normalize_reference_name(value)
    return ""


CLASS_KEYS = ("classe_genitore", "classe", "parent_class")
SUBCLASS_KEYS = ("sottoclasse_genitore", "sottoclasse", "parent_subclass")


def eligible_subclass_features(records, attributes):
    cls = normalize_reference_name(str(attributes.get("classe") or ""))
    sub = normalize_reference_name(str(attributes.get("sottoclasse") or ""))
    level = integer(attributes.get("livello"))
    if not (cls and sub and level):
        return []
    found = {}
    for record in records:
        if record.get("reference_type") != "class_feature":
            continue
        if feature_parent(record, CLASS_KEYS) != cls or feature_parent(record, SUBCLASS_KEYS) != sub:
            continue
        required = integer((record.get("attributes") or {}).get("livello"))
        name = normalize_reference_name(str(record.get("name") or ""))
        if required is None or required > level or not name:
            continue
        found.setdefault(name, (required, record))
    return [record for _, record in sorted(found.values(), key=lambda item: (item[0], item[1]["name"]))]
