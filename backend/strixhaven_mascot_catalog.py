"""Read-only verified Strixhaven mascot mechanics (chapter 7 stat blocks)."""
import re
from wild_shape_catalog import active_source
from reference_library import normalize_reference_name

# Exact source, identity and numerical attack facts. No descriptive text.
_MASCOTS = {
    "ref_79c61420d7870d8083db81a6d3239b6b": ("lorehold", "Mascotte Statua Spirituale", 26, 14, "medium", [("slam", "Schianto", 4, 1.5, 1, 6, 2, "contundente")]),
    "ref_baa0954d8e47d8b8cff550555d1f7d35": ("prismari", "Mascotte Elementale Artistica", 18, 11, "small", [("fire", "Fiammata Gioiosa", 3, 1.5, 2, 4, 1, "fuoco"), ("cold", "Dardo Malinconico", 3, 9, 2, 4, 1, "freddo")]),
    "ref_42bd1b8fd1bae74e856d52d787513e7e": ("quandrix", "Mascotte Frattale", 27, 12, "small", [("quantum", "Colpo Quantistico", 3, 1.5, 1, 4, 1, "forza")]),
    "ref_c8e1295287fc1fec1450b390f7129846": ("silverquill", "Mascotte Inchiostrino", 18, 13, "tiny", [("ink", "Macchia d'Inchiostro", 5, 1.5, 1, 4, 3, "psichico")]),
    "ref_a71bbfa1c58a903aac73ecfdc095b15e": ("witherbloom", "Mascotte Infestante", 22, 13, "tiny", [("bite", "Morso", 4, 1.5, 1, 4, 2, "perforante")]),
}
STRIXHAVEN_MASCOT_IDS = set(_MASCOTS)


def strixhaven_mascot_catalog(records, edition):
    if edition != "2014":
        return []
    output = []
    for r in records:
        data = _MASCOTS.get(r.get("id"))
        source = active_source(r, edition)
        if not data or not source or r.get("reference_type") != "monster":
            continue
        college, name, hp, ac, size, attacks = data
        if normalize_reference_name(r.get("name", "")) != normalize_reference_name(name):
            continue
        attrs = r.get("attributes") or {}
        hp_match = re.match(r"^\s*(\d+)\b", str(attrs.get("punti_ferita", "")))
        ac_match = re.match(r"^\s*(\d+)\b", str(attrs.get("classe_armatura", "")))
        if not hp_match or not ac_match or int(hp_match[1]) != hp or int(ac_match[1]) != ac:
            continue
        output.append({"id": r["id"], "name": name, "college": college, "hp": hp, "ac": ac, "size": size, "source": source,
                       "attacks": [{"id": i, "name": n, "bonus": b, "range": reach, "dice": d, "sides": s, "mod": m, "type": t} for i, n, b, reach, d, s, m, t in attacks]})
    return sorted(output, key=lambda x: x["college"])
