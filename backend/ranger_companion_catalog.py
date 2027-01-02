"""Structured, owner-reviewed 2014 Beast Master companion metadata.

Only verified beast records with real size, CR, AC, HP and hit dice may be
selected. Never pass the monster's prose or images to the play catalogue.
"""
import re

from reference_library import normalize_reference_name
from wild_shape_catalog import BEAST_TYPES, wild_shape_catalog
from wild_attack_profiles import _ATTACK, _DAMAGE, _HIT, _NATURAL, _attack, project_wild_attacks, project_wild_traits


_SIZE = {"minuscola": "tiny", "minuscolo": "tiny", "piccola": "small",
         "piccolo": "small", "media": "medium", "medio": "medium",
         "tiny": "tiny", "small": "small", "medium": "medium"}
_TYPES = "|".join(sorted(_DAMAGE, key=len, reverse=True))
_FLAT = re.compile(r"\b(\d+)\s+dann[oi]\s+(?:da\s+)?(" + _TYPES + r")\b", re.I)


def _own_companion_attacks(actions, scores, cr):
    """Recognize the owner's actual two common Italian attack formats,
    including fixed one-point hits. Unknown secondary effects are flagged,
    never fabricated or used to invent damage.
    """
    if not isinstance(actions, list):
        return {"attacks": [], "multiattack": None}
    cleaned = []
    for row in actions:
        if not isinstance(row, dict):
            cleaned.append({})
            continue
        desc = row.get("descrizione") or row.get("description")
        cleaned.append({**row, "descrizione": re.sub(r"\ba colpire\b", "al tiro per colpire", desc, flags=re.I)
                        if isinstance(desc, str) else desc})
    base = project_wild_attacks(cleaned, scores, cr)
    result = []
    for i, row in enumerate(cleaned[:30]):
        name, desc = row.get("nome") or row.get("name"), row.get("descrizione")
        if not isinstance(name, str) or not name or not isinstance(desc, str) or normalize_reference_name(name) == "multiattacco":
            continue
        if re.search(r"ricaric|riposo|al giorno|/giorno", name, re.I):
            continue
        head = _ATTACK.match(desc)
        if not head:
            continue
        explicit = normalize_reference_name(desc[:head.end()])
        if "incantesimo" in explicit:
            continue
        fixed, rolled = _FLAT.search(desc, head.end()), _HIT.search(desc, head.end())
        use_flat = fixed and (not rolled or fixed.start() < rolled.start())
        hit = fixed if use_flat else rolled
        if not hit or re.search(r"\bTS\b|tiro salvezza|se fallisce|se fallito", desc[head.end():hit.start()], re.I):
            continue
        if use_flat:
            damage = int(fixed[1])
            attack = int(head[1].replace(" ", ""))
            distance = float(head[3].replace(",", "."))
            long_range = float(head[4].replace(",", ".")) if head[4] else None
            if not 0 <= damage <= 20 or not -10 <= attack <= 25 or not 0 < distance <= 300 or long_range and not distance <= long_range <= 600:
                continue
            profile = {"id": str(i), "name": name, "mode": "melee" if head[2].lower() == "portata" else "ranged",
                       "attackBonus": attack, "range": distance, "longRange": long_range, "count": 0, "sides": 0,
                       "fixed": damage, "damageType": _DAMAGE[fixed[2].lower()],
                       "weapon": "arma" in explicit or normalize_reference_name(name) in _NATURAL,
                       "strengthBased": False}
        else:
            profile = _attack(name, desc, i, scores, cr)
            if not profile:
                continue

        tail = desc[hit.end():].strip(" .;,:")
        poison = _HIT.search(tail)
        if poison and _DAMAGE.get(poison[4].lower()) == "veleno":
            count, sides, extra = int(poison[1]), int(poison[2]), int((poison[3] or "0").replace(" ", ""))
            if 1 <= count <= 20 and sides in (4, 6, 8, 10, 12, 20) and -10 <= extra <= 20:
                dc = re.search(r"(?:TS|tiro salvezza)(?:\s+su|\s+di)?\s+Costituzione\s+CD\s*(\d+)", tail, re.I)
                if dc and 1 <= int(dc[1]) <= 30:
                    profile["rider"] = {"kind": "poison", "ability": "cos", "dc": int(dc[1]), "count": count,
                                        "sides": sides, "fixed": extra,
                                        "success": "half" if re.search(r"met[aà]", tail, re.I) else "none"}
                    # Remaining special conditions (e.g. paralysis at zero) require
                    # the actual target state not available in a single PC sheet.
                    profile["manualRider"] = bool(re.search(r"\b0\s+(?:punti ferita|PF)|paralizz|stabile", tail, re.I))
                elif not dc and re.match(r"pi[uù]\s+", tail, re.I):
                    profile["extraDamage"] = {"count": count, "sides": sides, "fixed": extra, "type": "veleno"}
                    profile["manualRider"] = bool(tail[poison.end():].strip(" .;,:"))
        grapple = re.search(r"(?:è|e)\s+afferrato\s*\(\s*CD\s*(\d+)\s+per\s+sfuggire\)", tail, re.I)
        if grapple and 1 <= int(grapple[1]) <= 30:
            profile["grapple"] = {"dc": int(grapple[1]), "limit": 2 if "due chele" in tail.lower() else 1,
                                  "restrained": "trattenuto" in tail.lower()}
            profile["manualRider"] = False
        if normalize_reference_name(name) == "risucchio di sangue" and all(t in tail.lower() for t in ("avvinghia", "dissanguamento", "10 punti")):
            drain = _HIT.search(tail) or re.search(r"\b5\s*\(\s*1d4\s*\+\s*3\s*\)\s*punti ferita", tail, re.I)
            if drain:
                profile["bloodDrain"] = {"count": 1, "sides": 4, "fixed": 3, "limit": 10}
                profile["manualRider"] = False
        if "manualRider" not in profile:
            profile["manualRider"] = bool(tail)
        result.append(profile)

    # Same exact wording as the owner's badger stat block. Match named
    # profiles, never substitute an arbitrary second attack.
    by_name = {normalize_reference_name(x["name"]): x["id"] for x in result}
    sequence = base.get("multiattack")
    if not sequence:
        for row in cleaned:
            if normalize_reference_name(str(row.get("nome") or row.get("name") or "")) != "multiattacco":
                continue
            desc = normalize_reference_name(str(row.get("descrizione") or ""))
            m = re.search(r"due attacchi uno con (?:il|la|gli) (.+?) e uno con (?:il|la|gli) (.+)$", desc)
            if m and m[1] in by_name and m[2] in by_name:
                sequence = [by_name[m[1]], by_name[m[2]]]
    if sequence and any(v not in {x["id"] for x in result} for v in sequence):
        sequence = None
    return {"attacks": result, "multiattack": sequence}


def _companion_traits(traits, attacks):
    result = project_wild_traits(traits)
    for row in traits if isinstance(traits, list) else []:
        if not isinstance(row, dict):
            continue
        name = normalize_reference_name(str(row.get("nome") or row.get("name") or ""))
        desc = str(row.get("descrizione") or row.get("description") or "")
        text = desc.lower()
        if name in ("volo sfuggente", "sorvolo") and "opportunità" in text and "vol" in text:
            result["flyby"] = True
        if name in ("anfibio", "anfibia") and "respirare" in text and "aria" in text and "acqua" in text:
            result["amphibious"] = True
        if name == "frenesia di sangue" and "vantaggio" in text and "punti ferita" in text:
            result["bloodFrenzy"] = True
        if name == "ben piantato" and all(x in text for x in ("vantaggio", "forza", "destrezza", "pron")):
            result["steadyFeet"] = True
        if name.startswith("implacabile") and all(x in text for x in ("7 danni", "0 pf", "1 pf")):
            result["relentless"] = {"threshold": 7, "hp": 1}
        if name == "carica" and re.search(r"6\s*m\s+in linea retta", text):
            dc = re.search(r"forza\s+CD\s*(\d+)", desc, re.I)
            damage = _HIT.search(desc)
            attack = next((r for r in attacks if normalize_reference_name(r["name"]) in normalize_reference_name(desc)), None)
            if dc and damage and attack and int(damage[1]) == 1 and int(damage[2]) in (4, 6, 8):
                result["charge"] = {"distance": 6, "attackId": attack["id"], "dc": int(dc[1]), "sides": int(damage[2]),
                                    "fixed": int((damage[3] or "0").replace(" ", "")), "type": _DAMAGE[damage[4].lower()]}
        if name == "balzo" and re.search(r"6\s*m\s+in linea retta", text) and "azione bonus" in text and "prono" in text:
            dc = re.search(r"Forza\s+CD\s*(\d+)", desc, re.I)
            claws = next((r for r in attacks if normalize_reference_name(r["name"]) == "artigli"), None)
            bite = next((r for r in attacks if normalize_reference_name(r["name"]) == "morso"), None)
            if dc and claws and bite:
                result["pounce"] = {"distance": 6, "attackId": claws["id"], "dc": int(dc[1]), "bonusId": bite["id"]}
    return result


def ranger_companion_catalog(records, edition):
    if edition != "2014":
        return []
    rows = [r for r in records if r.get("reference_type") == "monster"
            and (r.get("attributes") or {}).get("tipo_creatura") in BEAST_TYPES]
    by_id = {r.get("id"): r for r in rows}
    out = []
    for row in wild_shape_catalog(rows, edition):
        size = _SIZE.get(normalize_reference_name(str(row.get("size") or "")))
        if not size or row["cr"] > .25:
            continue
        original = by_id[row["id"]]
        a = original.get("attributes") or {}
        hp = re.fullmatch(r"\s*(\d+)\s*\(\s*(\d+)\s*d\s*(\d+)(?:\s*[-+]\s*\d+)?\s*\)\s*", str(a.get("punti_ferita", "")), re.I)
        if not hp:
            continue
        total, count, sides = map(int, hp.groups())
        if total != row["hp"] or not 1 <= count <= 100 or sides not in (4, 6, 8, 10, 12, 20):
            continue
        trusted_mechanics = any(ref.get("ruleset") == edition and ref.get("source_status") == "active"
                                and ref.get("source_text_scope") not in ("heading_only", "headings_only", "section_headings_only")
                                for ref in original.get("source_refs") or [] if isinstance(ref, dict))
        if not trusted_mechanics:
            continue
        attacks = _own_companion_attacks(a.get("azioni"), row["scores"], row["cr"])
        traits = _companion_traits(a.get("tratti"), attacks["attacks"])
        out.append({"id": row["id"], "name": row["name"], "source": row["source"],
                    "size": size, "cr": row["cr"], "hp": row["hp"], "ac": row["ac"],
                    "hitDice": count, "die": sides, "scores": row["scores"],
                    "speed": row["speed"], "flight": row["flight"], "swim": row["swim"],
                    "attackProfiles": attacks, "combatTraits": traits,
                    "skills": row["skills"], "saves": row["saves"]})
    return out
