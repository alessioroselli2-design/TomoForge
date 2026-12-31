"""Owner-verified bestiary metadata for Shepherd's spell-summoned creatures."""
import re
from fractions import Fraction
from wild_shape_catalog import active_source, BEAST_TYPES

FEY_TYPES = ("Folletto", "folletto", "Folletto (Elfo)", "Folletto (Goblinoide)", "folletto (goblinoide)", "fatato")
SUMMON_TYPES = BEAST_TYPES + FEY_TYPES


def summon_catalog(records, edition):
    if edition != "2014":
        return []
    output = []
    for row in records:
        source = active_source(row, edition)
        a = row.get("attributes") or {}
        kind = a.get("tipo_creatura")
        if not source or row.get("reference_type") != "monster" or kind not in SUMMON_TYPES:
            continue
        hp = re.fullmatch(r"\s*(\d+)\s*\(\s*(\d+)\s*d\s*(\d+)(?:\s*[-+]\s*\d+)?\s*\)\s*", str(a.get("punti_ferita", "")), re.I)
        cr = re.fullmatch(r"\s*(\d+(?:/\d+)?)(?:\s*\([^)]*\))?\s*", str(a.get("grado_sfida", "")))
        if not hp or not cr:
            continue
        base, dice, sides = map(int, hp.groups())
        try:
            challenge = float(Fraction(cr.group(1)))
        except (ValueError, ZeroDivisionError):
            continue
        name, rid = row.get("name"), row.get("id")
        if not isinstance(name, str) or not name.strip() or len(name) > 100 or not isinstance(rid, str) or not rid or not 1 <= base <= 9999 or not 1 <= dice <= 100 or sides not in (4, 6, 8, 10, 12, 20) or not 0 <= challenge <= 30:
            continue
        output.append({"id": rid, "name": name, "kind": "beast" if kind in BEAST_TYPES else "fey", "cr": challenge, "baseHP": base, "hitDice": dice, "source": source})
    return sorted(output, key=lambda r: (r["kind"], r["cr"], r["name"], r["id"]))
