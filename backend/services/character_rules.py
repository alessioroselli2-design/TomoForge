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


# Match the 2014 multiclass composition used by the app. A total character
# level is never a substitute for the level of one constituent class.
_MULTICLASS_ALIASES = {
    "barbaro": ("barbaro", "barbara", "barbarian"), "bardo": ("bardo", "barda", "bard"),
    "chierico": ("chierico", "chierica", "cleric"), "druido": ("druido", "druida", "druid"),
    "guerriero": ("guerriero", "guerriera", "fighter"), "monaco": ("monaco", "monaca", "monk"),
    "paladino": ("paladino", "paladina", "paladin"), "ranger": ("ranger", "esploratore", "esploratrice"),
    "ladro": ("ladro", "ladra", "rogue"), "stregone": ("stregone", "stregona", "sorcerer"),
    "warlock": ("warlock",), "mago": ("mago", "maga", "wizard"), "artefice": ("artefice", "artificer"),
}
_CLASS_DIE = {"barbaro": 12, "guerriero": 10, "paladino": 10, "ranger": 10, "stregone": 6, "mago": 6}
_MULTICLASS_REQUIREMENTS = {
    "barbaro": (("for",),), "bardo": (("car",),), "chierico": (("sag",),),
    "druido": (("sag",),), "guerriero": (("for", "des"),),
    "monaco": (("des",), ("sag",)), "paladino": (("for",), ("car",)),
    "ranger": (("des",), ("sag",)), "ladro": (("des",),),
    "stregone": (("car",),), "warlock": (("car",),), "mago": (("int",),),
    "artefice": (("int",),),
}
_SUBCLASS_LEVEL = {"chierico": 1, "stregone": 1, "warlock": 1, "druido": 2, "mago": 2}


def canonical_multiclass_name(value):
    normalized = normalize_reference_name(str(value or ""))
    return next((name for name, aliases in _MULTICLASS_ALIASES.items() if normalized in aliases), "")


def multiclass_lookup_names(name):
    return set(_MULTICLASS_ALIASES.get(name, ()))


def multiclass_manual_contexts(attributes):
    rows = attributes.get("livelli_classi")
    edition = str(attributes.get("regolamento") or attributes.get("ruleset") or "")
    if "2014" not in edition or "2024" in edition or not isinstance(rows, list) or not 2 <= len(rows) <= 13:
        raise ValueError("Composizione multiclasse 2014 non valida.")
    contexts = []
    for row in rows:
        if not isinstance(row, dict):
            raise ValueError("Composizione multiclasse non valida.")
        name, level = canonical_multiclass_name(row.get("classe")), integer(row.get("livello"))
        subclass = row.get("sottoclasse") or ""
        if not name or not level or not isinstance(subclass, str) or (subclass.strip() and level < _SUBCLASS_LEVEL.get(name, 3)):
            raise ValueError("Classe, livello o sottoclasse non validi nella composizione multiclasse.")
        contexts.append({"class": name, "level": level, "subclass": normalize_reference_name(subclass), "die": _CLASS_DIE.get(name, 8)})
    if len({c["class"] for c in contexts}) != len(contexts) or sum(c["level"] for c in contexts) != integer(attributes.get("livello")):
        raise ValueError("Le classi devono essere distinte e sommare al livello complessivo.")
    if contexts[0]["class"] != canonical_multiclass_name(attributes.get("classe")) or contexts[0]["subclass"] != normalize_reference_name(str(attributes.get("sottoclasse") or "")):
        raise ValueError("La classe iniziale non corrisponde alla composizione multiclasse.")
    return contexts


def validate_multiclass_card(attributes, *, previous=None):
    """Validate new/changed structured 2014 compositions at the save boundary.

    Do not revalidate unchanged legacy snapshots or turn-state/HP updates. A
    later temporary ability loss does not retroactively revoke a class.
    """
    if "livelli_classi" not in attributes:
        return
    identity = ("livelli_classi", "classe", "sottoclasse", "livello", "regolamento", "ruleset")
    if previous is not None and all(previous.get(key) == attributes.get(key) for key in identity):
        return
    contexts = multiclass_manual_contexts(attributes)
    # Continued advancement in an already acquired class does not require
    # requalifying for multiclass entry (the frontend also permits this).
    # Validate all structural rules above, and exempt only a genuine one-level
    # progression with the same classes and unchanged or newly chosen subclass.
    if previous is not None:
        try:
            old = multiclass_manual_contexts(previous)
        except ValueError:
            old = []
        if len(old) == len(contexts):
            gains = []
            for before, after in zip(old, contexts):
                gain = after["level"] - before["level"]
                if (before["class"] != after["class"] or gain not in (0, 1)
                        or before["subclass"] != after["subclass"]
                        and (before["subclass"] or gain != 1)):
                    break
                gains.append(gain)
            if len(gains) == len(contexts) and sum(gains) == 1:
                return
    errors = []
    for context in contexts:
        for group in _MULTICLASS_REQUIREMENTS[context["class"]]:
            if not any((integer(attributes.get(ability), 1, 30) or 0) >= 13 for ability in group):
                errors.append(f"{context['class'].capitalize()}: {' o '.join(a.upper() for a in group)} almeno 13")
    if errors:
        raise ValueError("Requisiti multiclasse: " + "; ".join(errors))
