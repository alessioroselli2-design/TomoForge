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
    "beffa crudele": (0, ("psichico",), ("saggezza",), None, True, False),
    "deflagrazione occulta": (0, ("forza",), (), "ranged", False, None),
    "frusta di spine": (0, ("perforante",), (), "melee", True, False),
    "produrre fiamma": (0, ("fuoco",), (), "ranged", False, None),
    "tocco gelido": (0, ("necrotico",), (), "ranged", True, False),
    "guida": (0, (), (), None, True, False),
    "resistenza": (0, (), (), None, True, False),
    "salvare i morenti": (0, (), (), None, True, False),
    "amicizia con gli animali": (1, (), ("saggezza",), None, True, True),
    "anatema": (1, (), ("carisma",), None, False, None),
    "armatura di agathys": (1, ("freddo",), (), None, False, None),
    "armatura magica": (1, (), (), None, True, False),
    "braccia di hadar": (1, ("necrotico",), ("forza",), None, False, None),
    "colpo intrappolante": (1, ("perforante",), ("forza",), None, False, None),
    "comando": (1, (), ("saggezza",), None, True, True),
    "dardo stregato": (1, ("fulmine",), (), "ranged", True, False),
    "duello obbligato": (1, (), ("saggezza",), None, True, False),
    "eroismo": (1, (), (), None, True, True),
    "globo cromatico": (1, ("acido", "freddo", "fuoco", "fulmine", "veleno", "tuono"), (), "ranged", True, False),
    "intimorire infernale": (1, ("fuoco",), ("destrezza",), None, True, False),
    "intralciare": (1, (), ("forza",), None, False, None),
    "luminescenza": (1, (), ("destrezza",), None, False, None),
    "passo veloce": (1, (), (), None, True, False),
    "protezione dal bene e dal male": (1, (), (), None, True, False),
    "punizione collerica": (1, ("psichico",), ("saggezza",), None, False, None),
    "punizione incandescente": (1, ("fuoco",), ("costituzione",), None, False, None),
    "punizione tonante": (1, ("tuono",), ("forza",), None, False, None),
    "raffica di spine": (1, ("perforante",), ("destrezza",), None, False, None),
    "risata incontenibile di tasha": (1, (), ("saggezza",), None, True, False),
    "saltare": (1, (), (), None, True, False),
    "santuario": (1, (), ("saggezza",), None, True, False),
    "scudo della fede": (1, (), (), None, True, False),
    "sortilegio": (1, ("necrotico",), (), None, False, None),
    "sussurri dissonanti": (1, ("psichico",), ("saggezza",), None, True, False),
    "unto": (1, (), ("destrezza",), None, False, None),
    "allucinazione di forza": (2, ("psichico",), ("intelligenza",), None, True, False),
    "arma spirituale": (2, ("forza",), (), "melee", False, None),
    "bagliore lunare": (2, ("radioso",), ("costituzione",), None, False, None),
    "calmare emozioni": (2, (), ("carisma",), None, False, None),
    "caratteristica potenziata": (2, (), (), None, True, True),
    "cecita sordita": (2, (), ("costituzione",), None, True, True),
    "cordone di frecce": (2, ("perforante",), ("destrezza",), None, False, None),
    "corona di follia": (2, (), ("saggezza",), None, True, False),
    "crescita di spine": (2, ("perforante",), (), None, False, None),
    "estasiare": (2, (), ("saggezza",), None, False, None),
    "folata di vento": (2, (), ("forza",), None, False, None),
    "freccia acida di melf": (2, ("acido",), (), "ranged", False, None),
    "ingrandire ridurre": (2, (), ("costituzione",), None, False, None),
    "lama infuocata": (2, ("fuoco",), (), "melee", False, None),
    "levitazione": (2, (), ("costituzione",), None, False, None),
    "movimenti del ragno": (2, (), (), None, True, False),
    "nube di pugnali": (2, ("tagliente",), (), None, False, None),
    "pelle coriacea": (2, (), (), None, True, False),
    "protezione dai veleni": (2, (), (), None, True, False),
    "punizione marchiante": (2, ("radioso",), (), None, False, None),
    "raggio di affaticamento": (2, (), ("costituzione",), "ranged", True, False),
    "ragnatela": (2, (), ("destrezza",), None, False, None),
    "ristorare inferiore": (2, (), (), None, True, False),
    "scurovisione": (2, (), (), None, True, False),
    "suggestione": (2, (), ("saggezza",), None, True, False),
    "vincolo di interdizione": (2, (), (), None, True, False),
    "zona di verita": (2, (), ("carisma",), None, False, None),
    "evoca raffica": (3, (), ("destrezza",), None, False, None),
    "fame di hadar": (3, ("freddo", "acido"), ("destrezza",), None, False, None),
    "forma gassosa": (3, (), (), None, True, False),
    "freccia folgorante": (3, ("fulmine",), ("destrezza",), None, False, None),
    "guardiani spirituali": (3, ("radioso", "necrotico"), ("saggezza",), None, False, None),
    "invocare il fulmine": (3, ("fulmine",), ("destrezza",), None, False, None),
    "lentezza": (3, (), ("saggezza",), None, False, None),
    "muro di vento": (3, ("contundente",), ("forza",), None, False, None),
    "nube maleodorante": (3, (), ("costituzione",), None, False, None),
    "paura": (3, (), ("saggezza",), None, False, None),
    "protezione dall energia": (3, (), (), None, True, False),
    "punizione accecante": (3, ("radioso",), ("costituzione",), None, False, None),
    "scagliare maledizione": (3, (), ("saggezza",), None, True, False),
    "tempesta di nevischio": (3, (), ("destrezza", "costituzione"), None, False, None),
    "tocco del vampiro": (3, ("necrotico",), (), "melee", False, None),
    "trama ipnotica": (3, (), ("saggezza",), None, False, None),
    "velocita": (3, (), (), None, True, False),
    "allucinazione mortale": (4, ("psichico",), ("saggezza",), None, True, False),
    "compulsione": (4, (), ("saggezza",), None, False, None),
    "dominare bestie": (4, (), ("saggezza",), None, True, False),
    "esilio": (4, (), ("carisma",), None, True, True),
    "guardiano della fede": (4, ("radioso",), ("destrezza",), None, False, None),
    "inaridire": (4, ("necrotico",), ("costituzione",), None, False, None),
    "interdizione alla morte": (4, (), (), None, True, False),
    "invisibilita superiore": (4, (), (), None, True, False),
    "liberta di movimento": (4, (), (), None, True, False),
    "metamorfosi": (4, (), ("saggezza",), None, True, False),
    "muro di fuoco": (4, ("fuoco",), ("destrezza",), None, False, None),
    "pelle di pietra": (4, (), (), None, True, False),
    "punizione demoralizzante": (4, ("psichico",), ("saggezza",), None, False, None),
    "rampicante afferrante": (4, (), ("destrezza",), None, False, None),
    "scudo di fuoco": (4, ("freddo", "fuoco"), (), None, False, None),
    "sfera elastica di otiluke": (4, (), ("destrezza",), None, False, None),
    "tempesta di ghiaccio": (4, ("contundente", "freddo"), ("destrezza",), None, False, None),
    "tentacoli neri di evard": (4, ("contundente",), ("destrezza",), None, False, None),
    "blocca mostri": (5, (), ("saggezza",), None, True, True),
    "colpo infuocato": (5, ("fuoco", "radioso"), ("destrezza",), None, False, None),
    "contagio": (5, (), ("costituzione",), "melee", True, False),
    "costrizione": (5, (), ("saggezza",), None, True, False),
    "dominare persone": (5, (), ("saggezza",), None, True, False),
    "evoca pioggia di armi": (5, (), ("destrezza",), None, False, None),
    "legame planare": (5, (), ("carisma",), None, True, False),
    "mano di bigby": (5, ("forza", "contundente"), (), "melee", False, None),
    "modificare memoria": (5, (), ("saggezza",), None, True, False),
    "muro di pietra": (5, (), ("destrezza",), None, False, None),
    "nube mortale": (5, ("veleno",), ("costituzione",), None, False, None),
    "onda distruttiva": (5, ("tuono", "radioso", "necrotico"), ("costituzione",), None, False, None),
    "piaga degli insetti": (5, ("perforante",), ("costituzione",), None, False, None),
    "punizione esiliante": (5, ("forza",), (), None, False, None),
    "ristorare superiore": (5, (), (), None, True, False),
    "scrutare": (5, (), ("saggezza",), None, False, None),
    "sembrare": (5, (), ("carisma",), None, False, None),
    "sogno": (5, ("psichico",), ("saggezza",), None, False, None),
    "bagliore solare": (6, ("radioso",), ("costituzione",), None, False, None),
    "barriera di lame": (6, ("tagliente",), ("destrezza",), None, False, None),
    "carne in pietra": (6, (), ("costituzione",), None, True, False),
    "catena di fulmini": (6, ("fulmine",), ("destrezza",), None, False, None),
    "cerchio di morte": (6, ("necrotico",), ("costituzione",), None, False, None),
    "danza irresistibile di otto": (6, (), ("saggezza",), None, True, False),
    "disintegrazione": (6, ("forza",), ("destrezza",), None, False, None),
    "ferire": (6, ("necrotico",), ("costituzione",), None, True, False),
    "guarigione": (6, (), (), None, True, False),
    "muro di ghiaccio": (6, ("freddo",), ("destrezza", "costituzione"), None, False, None),
    "muro di spine": (6, ("perforante", "tagliente"), ("destrezza",), None, False, None),
    "proibizione": (6, ("radioso", "necrotico"), (), None, False, None),
    "sfera congelante di otiluke": (6, ("freddo",), ("costituzione",), None, False, None),
    "sguardo penetrante": (6, (), ("saggezza",), None, False, None),
    "suggestione di massa": (6, (), ("saggezza",), None, False, None),
    "visione del vero": (6, (), (), None, True, False),
    "dito della morte": (7, ("necrotico",), ("costituzione",), None, True, False),
    "inversione della gravita": (7, (), ("destrezza",), None, False, None),
    "palla di fuoco ritardata": (7, ("fuoco",), ("destrezza",), None, False, None),
    "parola divina": (7, (), ("carisma",), None, False, None),
    "rigenerazione": (7, (), (), None, True, False),
    "spada di mordenkainen": (7, ("forza",), (), "melee", False, None),
    "spruzzo prismatico": (7, ("acido", "freddo", "fuoco", "fulmine", "veleno"), ("destrezza",), None, False, None),
    "tempesta di fuoco": (7, ("fuoco",), ("destrezza",), None, False, None),
    "dominare mostri": (8, (), ("saggezza",), None, True, False),
    "esplosione solare": (8, ("radioso",), ("costituzione",), None, False, None),
    "nube incendiaria": (8, ("fuoco",), ("destrezza",), None, False, None),
    "parola del potere stordire": (8, (), ("costituzione",), None, True, False),
    "regressione mentale": (8, ("psichico",), ("intelligenza",), None, True, False),
    "terremoto": (8, (), ("destrezza",), None, False, None),
    "tsunami": (8, ("contundente",), ("forza",), None, False, None),
    "vuoto mentale": (8, (), (), None, True, False),
    "fatale": (9, ("psichico",), ("saggezza",), None, False, None),
    "imprigionare": (9, (), ("saggezza",), None, True, False),
    "muro prismatico": (9, ("acido", "freddo", "fuoco", "fulmine", "veleno"), ("destrezza",), None, False, None),
    "parola del potere guarire": (9, (), (), None, True, False),
    "parola del potere uccidere": (9, (), (), None, True, False),
    "previsione": (9, (), (), None, True, False),
    "sciame di meteore": (9, ("fuoco", "contundente"), ("destrezza",), None, False, None),
    "tempesta di vendetta": (9, ("tuono", "acido", "fulmine", "contundente"), ("costituzione", "destrezza"), None, False, None),
}

# One actual immediate damage roll. Multi-ray spells are per ray/beam;
# recurring or multi-component damage is intentionally not guessed.
_DAMAGE_DICE = {
    "beffa crudele": {"count": 1, "sides": 4, "up": 0, "mode": "save", "saveSuccess": "none", "fixed": 0},
    "dardo di fuoco": {"count": 1, "sides": 10, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "deflagrazione occulta": {"count": 1, "sides": 10, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0, "per": "beam"},
    "fiamma sacra": {"count": 1, "sides": 8, "up": 0, "mode": "save", "saveSuccess": "none", "fixed": 0},
    "fiotto acido": {"count": 1, "sides": 6, "up": 0, "mode": "save", "saveSuccess": "none", "fixed": 0},
    "frusta di spine": {"count": 1, "sides": 6, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "produrre fiamma": {"count": 1, "sides": 8, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "raggio di gelo": {"count": 1, "sides": 8, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "spruzzo velenoso": {"count": 1, "sides": 12, "up": 0, "mode": "save", "saveSuccess": "none", "fixed": 0},
    "stretta folgorante": {"count": 1, "sides": 8, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "tocco gelido": {"count": 1, "sides": 8, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "braccia di hadar": {"count": 2, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "dardo tracciante": {"count": 4, "sides": 6, "up": 1, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "globo cromatico": {"count": 3, "sides": 8, "up": 1, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "infliggi ferite": {"count": 3, "sides": 10, "up": 1, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "intimorire infernale": {"count": 2, "sides": 10, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "mani brucianti": {"count": 3, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "onda tonante": {"count": 2, "sides": 8, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "raggio di infermita": {"count": 2, "sides": 8, "up": 1, "mode": "attack", "saveSuccess": None, "fixed": 0},
    "sussurri dissonanti": {"count": 3, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "frantumare": {"count": 3, "sides": 8, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "raggio rovente": {"count": 2, "sides": 6, "up": 0, "mode": "attack", "saveSuccess": None, "fixed": 0, "per": "ray"},
    "fulmine": {"count": 8, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "palla di fuoco": {"count": 8, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "cono di freddo": {"count": 8, "sides": 8, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "catena di fulmini": {"count": 10, "sides": 8, "up": 0, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "cerchio di morte": {"count": 8, "sides": 6, "up": 2, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "disintegrazione": {"count": 10, "sides": 6, "up": 3, "mode": "save", "saveSuccess": "none", "fixed": 40},
    "sfera congelante di otiluke": {"count": 10, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "dito della morte": {"count": 7, "sides": 8, "up": 0, "mode": "save", "saveSuccess": "half", "fixed": 30},
    "tempesta di fuoco": {"count": 7, "sides": 10, "up": 0, "mode": "save", "saveSuccess": "half", "fixed": 0},
    "esplosione solare": {"count": 12, "sides": 6, "up": 0, "mode": "save", "saveSuccess": "half", "fixed": 0},
}

# Separate periodic profiles; no damage is assumed on casting/moving an area.
# 2014 PHB and Sage Advice: actual creature entry/start/ending turn events.
_PERIODIC_DICE = {
    "bagliore lunare": {"count": 2, "sides": 10, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0, "triggers": ["start", "enter"], "damageTypes": ["radioso"], "save": "costituzione", "move": {"action": "action", "meters": 18, "later": True}, "shapechanger": True},
    "nube di pugnali": {"count": 4, "sides": 4, "up": 2, "mode": "direct", "saveSuccess": None, "fixed": 0, "triggers": ["start", "enter"], "damageTypes": ["tagliente"]},
    "sfera infuocata": {"count": 2, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0, "triggers": ["end", "ram"], "damageTypes": ["fuoco"], "save": "destrezza", "move": {"action": "bonus", "meters": 9, "later": False}},
    "guardiani spirituali": {"count": 3, "sides": 8, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0, "triggers": ["start", "enter"], "damageTypes": ["radioso", "necrotico"], "save": "saggezza", "designations": True},
}



def phb_spell_mechanics(name_key, level):
    if name_key == "scudo" and level == 1:
        # PHB 2014 p.275: actual reaction, +5 AC until next turn, immune to magic missile.
        return {"shield_spell_verified": {"armorBonus": 5, "magicMissileImmunity": True, "duration": "next-turn"}}
    if name_key == "immagine speculare" and level == 2:
        # PHB 2014 p.243: attacks only, actual d20, 3/2/1 duplicates, own Dexterity.
        return {"illusion_defense_verified": {"kind": "mirror", "duplicates": 3, "thresholds": [11, 8, 6], "acBase": 10}}
    if name_key == "sfocatura" and level == 2:
        # PHB 2014 p.277: sight-dependent attack rolls against the caster.
        return {"illusion_defense_verified": {"kind": "blur", "disadvantage": True}}
    row = _ROWS.get(name_key)
    if row is None or row[0] != level:
        return {}
    _, types, saves, attack, single, upcast = row
    facts = {}
    if name_key == "dardo incantato":
        # PHB 2014 p.228: simultaneous force darts, not attack rolls.
        facts["magic_missile_verified"] = {"base": 3, "up": 1, "sides": 4, "fixed": 1, "rangeMeters": 36, "simultaneous": True}
    if name_key == "arma spirituale":
        # PHB 2014 p.215: attack on cast and repeat on later bonus actions.
        facts["persistent_melee_verified"] = {"kind": "spiritual-weapon", "count": 1, "sides": 8, "upEvery": 2,
                                                 "rangeMeters": 18, "moveMeters": 6, "reachMeters": 1.5,
                                                 "damageType": "forza", "repeatAction": "bonus", "abilityDamage": True,
                                                 "healHalf": False, "concentration": False}
    elif name_key == "tocco del vampiro":
        # PHB 2014 pp.285–286: repeat melee hit and self-healing from actual damage.
        facts["persistent_melee_verified"] = {"kind": "vampiric-touch", "count": 3, "sides": 6, "upEvery": 1,
                                                 "rangeMeters": 0, "moveMeters": 0, "reachMeters": 1.5,
                                                 "damageType": "necrotico", "repeatAction": "action", "abilityDamage": False,
                                                 "healHalf": True, "concentration": True}
    if name_key == "interdizione alla morte":
        facts["death_ward_verified"] = True
    if types:
        facts.update(infligge_danno=True, tipi_danno=list(types))
    # These use the actual ammunition/weapon damage type, not a fixed type.
    if name_key in {"evoca raffica", "evoca pioggia di armi"}:
        facts["infligge_danno"] = True
    if saves:
        facts.update(richiede_tiro_salvezza=True, tiro_salvezza=", ".join(saves))
    profile = _DAMAGE_DICE.get(name_key)
    if profile:
        facts["danno_dadi_verificati"] = dict(profile)
    periodic = _PERIODIC_DICE.get(name_key)
    if periodic:
        facts["danno_periodico_verificato"] = dict(periodic)
    if attack:
        facts["attacco_incantesimo"] = attack
    if single:
        facts.update(bersagli_massimi=1, bersagli_solo_creature=True, bersagli_aumento_slot=upcast)
    elif name_key == "dardo di fuoco":
        # PHB 2014: one creature OR object; not eligible for Twinned Spell,
        # but a single selected creature may be targeted by War Caster.
        facts.update(bersagli_massimi=1, bersagli_solo_creature=False, bersagli_aumento_slot=False)
    return facts
