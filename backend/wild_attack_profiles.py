"""Extract only positive, structured attack facts from reviewed 2014 stat blocks."""
import re
from reference_library import normalize_reference_name

_DAMAGE = {
    "contundenti": "contundente", "contundente": "contundente", "perforanti": "perforante", "perforante": "perforante",
    "taglienti": "tagliente", "tagliente": "tagliente", "fuoco": "fuoco", "freddo": "freddo", "acido": "acido",
    "fulmine": "fulmine", "tuono": "tuono", "veleno": "veleno", "necrotici": "necrotico", "necrotico": "necrotico",
    "radiosi": "radioso", "radioso": "radioso", "psichici": "psichico", "psichico": "psichico", "forza": "forza",
}
_NATURAL = {"morso", "artigli", "artiglio", "schianto", "becco", "corna", "corno", "coda", "tentacolo", "tentacoli",
            "pungiglione", "zoccoli", "zoccolo", "incornata", "incornare", "calpestare", "tocco", "zanne", "pugno", "proboscide"}
_ATTACK = re.compile(
    r"^\s*(?:(?:attacco\s+(?:(?:con\s+)?(?:arma|incantesimo)\s+)?(?:da|in|a)\s+(?:mischia|distanza)\s*:?)\s*)?"
    r"([+-]\s*\d+)\s*(?:al tiro per colpire)?\s*,\s*(portata|gittata)\s+(\d+(?:[,.]\d+)?)(?:\s*/\s*(\d+(?:[,.]\d+)?))?\s*m\b",
    re.I,
)
_HIT = re.compile(r"\b\d+\s*\(\s*(\d+)\s*d\s*(\d+)\s*([+-]\s*\d+)?\s*\)\s*(?:danni\s+)?(?:da\s+)?(" +
                  "|".join(sorted(_DAMAGE, key=len, reverse=True)) + r")\b", re.I)


_PRONE = re.compile(r"^TS\s+(Forza|Destrezza|Costituzione)\s+CD\s*(\d+)\s+o\s+(?:il\s+)?bersaglio\s+(?:cade\s+)?prono\b", re.I)
_POISON = re.compile(r"^pi[uù]\s+\d+\s*\(\s*(\d+)\s*d\s*(\d+)\s*([+-]\s*\d+)?\s*\)\s*(?:danni\s+)?(?:da\s+)?veleno[,;]\s*TS\s+Costituzione\s+CD\s*(\d+)\s+per\s+met[aà]\s+veleno\b", re.I)
_SAVE = {"forza": "for", "destrezza": "des", "costituzione": "cos"}


def _rider(tail):
    prone = _PRONE.match(tail)
    if prone and 1 <= int(prone[2]) <= 30:
        return {"kind": "prone", "ability": _SAVE[prone[1].lower()], "dc": int(prone[2])}, tail[prone.end():].strip(" .;,:")
    poison = _POISON.match(tail)
    if poison:
        count, sides, fixed, dc = int(poison[1]), int(poison[2]), int((poison[3] or "0").replace(" ", "")), int(poison[4])
        if 1 <= count <= 20 and sides in (4, 6, 8, 10, 12, 20) and -10 <= fixed <= 20 and 1 <= dc <= 30:
            return {"kind": "poison", "ability": "cos", "dc": dc, "count": count, "sides": sides, "fixed": fixed}, tail[poison.end():].strip(" .;,:")
    return None, tail


def project_wild_traits(traits):
    pack = False
    senses = set()
    for row in traits if isinstance(traits, list) else []:
        if not isinstance(row, dict):
            continue
        raw_name = row.get("nome") or row.get("name")
        raw_desc = row.get("descrizione") or row.get("description")
        if not isinstance(raw_name, str) or not isinstance(raw_desc, str):
            continue
        name = normalize_reference_name(raw_name)
        desc = raw_desc.lower()
        if name in ("tattiche del branco", "tattiche di branco", "pack tactics") and all(t in desc for t in ("vantaggio", "colpire", "alleat", "non incapacit")) and re.search(r"1[,.]5\s*m", desc):
            pack = True
        if "acut" in name and "vantaggio" in desc and "percezione" in desc:
            for word, key in (("olfatto", "smell"), ("udito", "hearing"), ("vista", "sight")):
                if word in name and word in desc:
                    senses.add(key)
    return {"packTactics": pack, "acuteSenses": sorted(senses)}


def _distance(raw):
    return float(raw.replace(",", "."))


def _attack(name, description, idx, scores, cr):
    match = _ATTACK.match(description)
    if not match:
        return None
    hit = _HIT.search(description, match.end())
    if not hit or re.search(r"\bTS\b|tiro salvezza|se fallisce|se fallito", description[match.end():hit.start()], re.I):
        return None
    attack, count, sides, fixed = int(match[1].replace(" ", "")), int(hit[1]), int(hit[2]), int((hit[3] or "0").replace(" ", ""))
    distance = _distance(match[3])
    long_range = _distance(match[4]) if match[4] else None
    if not -10 <= attack <= 25 or not 1 <= count <= 20 or sides not in (4, 6, 8, 10, 12, 20) or not -10 <= fixed <= 20 or not 0 < distance <= 300 or long_range is not None and not distance <= long_range <= 600:
        return None
    mode = "melee" if match[2].lower() == "portata" else "ranged"
    explicit = normalize_reference_name(description[:match.end()])
    if "incantesimo" in explicit:
        return None
    natural = normalize_reference_name(name) in _NATURAL
    weapon = natural or "arma" in explicit
    # Fixed high damage modifier cannot alone establish Strength use. Require
    # differentiation from Dexterity plus consistent printed proficiency.
    pb = max(2, 2 + int(max(0, cr - 1) // 4))
    str_mod, dex_mod = (scores["for"] - 10) // 2, (scores["des"] - 10) // 2
    strength = weapon and mode == "melee" and str_mod != dex_mod and attack == str_mod + pb and fixed == str_mod
    tail = description[hit.end():].strip(" .;,:")
    rider, tail = _rider(tail)
    return {"id": str(idx), "name": name, "mode": mode, "attackBonus": attack, "range": distance,
            "longRange": long_range, "count": count, "sides": sides, "fixed": fixed,
            "damageType": _DAMAGE[hit[4].lower()], "weapon": weapon, "strengthBased": strength,
            "manualRider": bool(tail), **({"rider": rider} if rider else {})}


def project_wild_attacks(actions, scores, cr):
    if not isinstance(actions, list):
        return {"attacks": [], "multiattack": None}
    profiles = []
    multi = []
    for idx, row in enumerate(actions[:30]):
        if not isinstance(row, dict):
            continue
        name, desc = row.get("nome") or row.get("name"), row.get("descrizione") or row.get("description")
        if not isinstance(name, str) or not 1 <= len(name) <= 100 or not isinstance(desc, str):
            continue
        if normalize_reference_name(name) == "multiattacco":
            multi.append(desc)
            continue
        # Recharge or per-day attacks need a different resource ledger;
        # never advertise them as freely repeatable.
        if re.search(r"ricaric|riposo|al giorno|/giorno", name, re.I):
            continue
        profile = _attack(name, desc, idx, scores, cr)
        if profile:
            profiles.append(profile)
    by_name = {}
    for profile in profiles:
        key = normalize_reference_name(profile["name"])
        if key in by_name:
            by_name[key] = None
        else:
            by_name[key] = profile["id"]
    sequence = None
    if len(multi) == 1:
        text = normalize_reference_name(multi[0])
        repeated = re.fullmatch(r"(due|tre) attacchi (.+)", text)
        mixed = re.fullmatch(r"un attacco (.+) e uno (.+)", text)
        names = [repeated[2]] * (2 if repeated[1] == "due" else 3) if repeated else [mixed[1], mixed[2]] if mixed else []
        if names and all(by_name.get(name) is not None for name in names):
            sequence = [by_name[name] for name in names]
    return {"attacks": profiles, "multiattack": sequence}


def project_wild_specials(creature_name, actions):
    """Recognize the canonical 2014 giant spider Web action without guessing
    recharge effects or converting a target's escape ability check into a save.
    """
    if normalize_reference_name(creature_name) != "ragno gigante" or not isinstance(actions, list):
        return []
    found = []
    for row in actions:
        if not isinstance(row, dict):
            continue
        name, desc = row.get("nome") or row.get("name"), row.get("descrizione") or row.get("description")
        if not isinstance(name, str) or not isinstance(desc, str) or normalize_reference_name(name) != "ragnatela ricarica 5 6":
            continue
        m = _ATTACK.match(desc)
        text = desc.lower()
        if (m and int(m[1].replace(" ", "")) == 5 and m[2].lower() == "gittata" and _distance(m[3]) == 9
                and m[4] and _distance(m[4]) == 18 and all(k in text for k in ("trattenut", "forza", "fuoco", "contundent", "veleno", "psichic"))
                and re.search(r"CD\s*12\b", desc, re.I) and re.search(r"CA\s*10\b", desc, re.I) and re.search(r"\b5\s*PF\b", desc, re.I)):
            found.append({"id": "web", "kind": "web", "name": "Ragnatela", "attackBonus": 5, "range": 9, "longRange": 18,
                          "rechargeMin": 5, "escapeDC": 12, "objectAc": 10, "objectHp": 5,
                          "immunity": ["contundente", "veleno", "psichico"], "vulnerability": ["fuoco"]})
    return found if len(found) == 1 else []
