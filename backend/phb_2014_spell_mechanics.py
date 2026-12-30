"""Positive mechanical facts from the verified owner PHB 2014 records.

No spell prose is copied. Each entry is keyed by the exact normalized spell
name and level. Omitted values remain unknown; this is not an exhaustive
spell catalogue. Use only with a verified active PHB source.
"""
# name: (level, damage types, saving throw abilities, spell attack kind,
# creature-only single target, upcast adds targets).
_ROWS = {
    "blocca persone": (2, (), ("saggezza",), None, True, True),
    "charme su persone": (1, (), ("saggezza",), None, True, True),
    "confusione": (4, (), ("saggezza",), None, False, None),
    "cono di freddo": (5, ("freddo",), ("costituzione",), None, False, None),
    "cura ferite": (1, (), (), None, True, False),
    "dardo di fuoco": (0, ("fuoco",), (), "ranged", False, False),
    "dardo incantato": (1, ("forza",), (), None, False, True),
    "dardo tracciante": (1, ("radioso",), (), "ranged", True, False),
    "fiamma sacra": (0, ("radioso",), ("destrezza",), None, True, False),
    "fiotto acido": (0, ("acido",), ("destrezza",), None, False, False),
    "frantumare": (2, ("tuono",), ("costituzione",), None, False, None),
    "fulmine": (3, ("fulmine",), ("destrezza",), None, False, None),
    "infliggi ferite": (1, ("necrotico",), (), "melee", True, False),
    "invisibilita": (2, (), (), None, True, True),
    "mani brucianti": (1, ("fuoco",), ("destrezza",), None, False, None),
    "onda tonante": (1, ("tuono",), ("costituzione",), None, False, None),
    "palla di fuoco": (3, ("fuoco",), ("destrezza",), None, False, None),
    "parola guaritrice": (1, (), (), None, True, False),
    "raggio di gelo": (0, ("freddo",), (), "ranged", True, False),
    "raggio di infermita": (1, ("veleno",), ("costituzione",), "ranged", True, False),
    "raggio rovente": (2, ("fuoco",), (), "ranged", False, True),
    "riscaldare il metallo": (2, ("fuoco",), ("costituzione",), None, False, None),
    "sfera infuocata": (2, ("fuoco",), ("destrezza",), None, False, None),
    "spruzzo velenoso": (0, ("veleno",), ("costituzione",), None, True, False),
    "stretta folgorante": (0, ("fulmine",), (), "melee", True, False),
    "volare": (3, (), (), None, True, True),
}


def phb_spell_mechanics(name_key, level):
    row = _ROWS.get(name_key)
    if row is None or row[0] != level:
        return {}
    _, types, saves, attack, single, upcast = row
    facts = {}
    if types:
        facts.update(infligge_danno=True, tipi_danno=list(types))
    if saves:
        facts.update(richiede_tiro_salvezza=True, tiro_salvezza=", ".join(saves))
    if attack:
        facts["attacco_incantesimo"] = attack
    if single:
        facts.update(bersagli_massimi=1, bersagli_solo_creature=True, bersagli_aumento_slot=upcast)
    elif name_key == "dardo di fuoco":
        facts["bersagli_solo_creature"] = False
    return facts
