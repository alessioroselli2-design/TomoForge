"""Small owner-scoped projections for class-rule play and the preview classroom."""
import re
from phb_2014_spell_mechanics import phb_spell_mechanics

# Reviewed names and aliases from owner PHB 118–119, Xanathar 59–60,
# Tasha 74–75. These identifiers represent rules, not forged cards.
INVOCATION_RULES = {
    "deflagrazione agonizzante": "agonizing", "deflagrazione respingente": "repelling",
    "vista del diavolo": "devil", "lancia occulta": "spear", "balzo ultraterreno": "leap", "armatura delle ombre": "armor", "vigore immondo": "vigor",
    "maschera dei mille volti": "mask", "maschera dei molti volti": "mask", "visioni velate": "visions", "vista dell occulto": "sight", "libro degli antichi segreti": "ancient-secrets", "lama assetata": "thirsting-blade", "filo assetato": "thirsting-blade", "arma del patto migliorata": "improved-pact-weapon",
    "catene di carceri": "chains-carceri", "fardello mentale": "mire-mind", "influenza seducente": "beguiling-influence", "ladro dei cinque fati": "thief-fates",
    "lingue delle bestie": "beast-speech", "maestro di mille forme": "master-myriad", "occhi del custode delle rune": "rune-eyes", "parola temibile": "dreadful-word", "passo ascendente": "ascendant-step", "presagio di sventura": "sign-ill-omen", "scultore della carne": "sculptor-flesh", "servitori del caos": "minions-chaos", "succhiavita": "lifedrinker", "sussurri dalla tomba": "whispers-grave", "sussurri stregati": "bewitching-whispers", "visione dei reami lontani": "visions-realms", "vista stregata": "witch-sight", "voce del signore delle catene": "voice-chain", "sguardo delle due menti": "gaze-two-minds", "tutt uno con le ombre": "one-shadows",
    "aspetto della luna": "aspect-moon", "dono delle profondita": "gift-depths", "fuga dell ingannatore": "tricksters-escape", "lancia della letargia": "lance-lethargy", "stretta di hadar": "grasp-hadar", "stretta di badar": "grasp-hadar", "sudario delle ombre": "shroud-shadow", "dono degli imperituri": "gift-ever-living", "punizione occulta": "eldritch-smite",
    "mente occulta": "eldritch-mind", "schiavitu immortale": "undying-servitude", "mantello di mosche": "cloak-flies", "sguardo fantasma": "ghost-gaze", "sortilegio della pazzia": "maddening-hex", "sortilegio implacabile": "relentless-hex", "tomba di levistus": "tomb-levistus", "castigo del talismano": "rebuke-talisman", "protezione del talismano": "protection-talisman", "legame del talismano": "bond-talisman", "scrittura lontana": "far-scribe", "dono del protettore": "gift-protectors", "investitura del signore delle catene": "investment-chain",
}
# PHB options absent as individual owner rows are still present on the original
# source-verified class chapter. Use an explicit read-only virtual reference,
# never fabricate a Supabase ID or add a new collection card.
_PHB_INVOCATION_INDEX = {
    118: {"armor": "Armatura delle Ombre", "leap": "Balzo Ultraterreno", "chains-carceri": "Catene di Carceri", "agonizing": "Deflagrazione Agonizzante", "repelling": "Deflagrazione Respingente", "mire-mind": "Fardello Mentale", "beguiling-influence": "Influenza Seducente", "thief-fates": "Ladro dei Cinque Fati", "thirsting-blade": "Lama Assetata", "spear": "Lancia Occulta", "ancient-secrets": "Libro degli Antichi Segreti"},
    119: {"beast-speech": "Lingue delle Bestie", "master-myriad": "Maestro di Mille Forme", "mask": "Maschera dei Molti Volti", "rune-eyes": "Occhi del Custode delle Rune", "dreadful-word": "Parola Temibile", "ascendant-step": "Passo Ascendente", "sign-ill-omen": "Presagio di Sventura", "sculptor-flesh": "Scultore della Carne", "minions-chaos": "Servitori del Caos", "lifedrinker": "Succhiavita", "whispers-grave": "Sussurri dalla Tomba", "bewitching-whispers": "Sussurri Stregati", "vigor": "Vigore Immondo", "visions-realms": "Visione dei Reami Lontani", "visions": "Visioni Velate", "devil": "Vista del Diavolo", "sight": "Vista dell’Occulto", "witch-sight": "Vista Stregata", "voice-chain": "Voce del Signore delle Catene", "gaze-two-minds": "Sguardo delle Due Menti", "one-shadows": "Tutt’Uno con le Ombre"},
}
# Spell grants do not imply ordinary list membership. Exact spell names/levels
# come from the original sources; common OCR/translation variants are explicit.
INVOCATION_SPELL_TIERS = {
    1: {"armatura magica", "salto", "saltare", "anatema", "vita falsata", "camuffare se stesso", "immagine silenziosa", "individuazione del magico", "parlare con gli animali"},
    2: {"alterare se stesso", "levitazione", "invisibilita"},
    3: {"lentezza", "scagliare maledizione", "parlare con i morti", "respirare sott acqua", "animare morti", "inviare"},
    4: {"confusione", "metamorfosi", "compulsione", "occhio arcano", "liberta di movimento"},
    5: {"blocca mostri", "evoca elementale"},
}

ADVANCE_FEAT_NAMES = {
    "maestria dei veleni",
    "poisoner",
    "pistolero",
    "gunner",
    "marchio del drago aberrante",
    "aberrant dragonmark",
    "cartomante",
    "cartomancer",
    "iniziato di strixhaven",
    "strixhaven initiate",
    "mascotte di strixhaven",
    "strixhaven mascot",
    "talento lama fantasma",
    "talento: lama fantasma",
    "lama fantasma",
    "revenant blade",
    "iniziato dell alta stregoneria",
    "initiate of high sorcery",
    "adepto delle vesti nere",
    "adept of the black robes",
    "adepto delle vesti rosse",
    "adept of the red robes",
    "adepto delle vesti bianche",
    "adept of the white robes",
    "prescelto divino",
    "divinely favored",

    "discendente dei piani esterni",
    "scion of the outer planes",
    "discendente malefico",
    "baleful scion",
    "erede della rettitudine",
    "righteous heritor",
    "agente dell ordine",
    "agent of order",
    "compagno del caos",
    "cohort of chaos",
    "emissario delle terre esterne",
    "outlands envoy",
    "viandante planare",
    "planar wanderer",

    "cavaliere della corona",
    "cavaliere della rosa",
    "cavaliere della spada",
    "knight of the crown",
    "knight of the rose",
    "knight of the sword",
    "scudiero di solamnia",
    "squire of solamnia",

    "ardore dei giganti del fuoco",
    "ember of the fire giant",
    "entusiasmo dei giganti delle pietre",
    "furia dei giganti del gelo",
    "fury of the frost giant",
    "guile of the cloud giant",
    "keenness of the stone giant",
    "scaltrezza dei giganti delle nuvole",
    "soul of the storm giant",
    "spirito dei giganti delle tempeste",
    "vigor of the hill giant",
    "vigore dei giganti delle colline",

    "abile",
    "abilita impeccabile",
    "adepto di metamagia",
    "adepto elementale",
    "adepto marziale",
    "adepto occulto",
    "aggressore selvaggio",
    "agilita tarchiata",
    "appostato",
    "alert",
    "allerta",
    "alta magia drow",
    "artificer initiate",
    "atleta",
    "attaccante selvaggio",
    "attore",
    "bisturi da battaglia",
    "bountiful luck",
    "carica",
    "cecchino magico",
    "chef",
    "colpo dei giganti",
    "combattente a due armi",
    "combattente in sella",
    "condottiero ispiratore",
    "contaminazione fatata",
    "contaminazione ombrosa",
    "corazze leggere",
    "corazze medie",
    "corazze pesanti",
    "costituzione infernale",
    "crusher",
    "cuoco",
    "dragon hide",
    "dragon fear",
    "drow high magic",
    "duellante difensivo",
    "dwarven fortitude",
    "eldritch adept",
    "elven accuracy",
    "esperto di balestre",
    "esperto di dungeon",
    "esperto in balestre",
    "fade away",
    "fey teleportation",
    "fey touched",
    "fiamme di flegesto",
    "fighting initiate",
    "flames of phlegethos",
    "fortuna generosa",
    "fortunato",
    "forgiarune",
    "furia orchesca",
    "grappler",
    "guaritore",
    "incantatore da guerra",
    "incantatore rituale",
    "infernal constitution",
    "iniziato alla magia",
    "inspiring leader",
    "leader ispiratore",
    "linguista",
    "lottatore",
    "lottatore da taverna",
    "maestro d armi",
    "maestro d armi possenti",
    "maestro degli scudi",
    "maestro delle armature medie",
    "maestro delle armature pesanti",
    "maestro delle armi su asta",
    "maestro in armi pesanti",
    "magia degli elfi dei boschi",
    "magia degli svirfneblin",
    "magia svirfneblin",
    "magic initiate",
    "martello vivente",
    "martial adept",
    "mente acuta",
    "mobilita",
    "mounted combatant",
    "orcish fury",
    "osservatore",
    "pelle di drago",
    "paura draconica",
    "piercer",
    "precisione elfica",
    "prodigio",
    "prodigy",
    "resiliente",
    "ritual caster",
    "robusto",
    "rudimenti da artefice",
    "rudimenti da guerriero",
    "rune carver",
    "rune shaper",
    "scomparire",
    "second chance",
    "seconda possibilita",
    "sentinella",
    "shadow touched",
    "skill expert",
    "skulker",
    "slasher",
    "spell sniper",
    "squat nimbleness",
    "sterminatore di maghi",
    "stile penetrante",
    "strike of the giants",
    "svirfneblin magic",
    "tavern brawler",
    "telecinesi",
    "telekinetic",
    "telepathic",
    "telepatia",
    "teletrasporto fatato",
    "tempra nanica",
    "tenace",
    "tiratore di incantesimi",
    "tiratore di prima",
    "tiratore scelto",
    "tough",
    "wood elf magic",
}

PLAY_SPELL_NAMES = {"dardo incantato", "cura ferite", "benedizione", "marchio del cacciatore", "deflagrazione occulta", "sortilegio", "parola guaritrice", "guida", "dissolvi magie", "palla di fuoco", "scudo", "armatura magica", "vita falsata", "camuffare se stesso", "immagine silenziosa", "individuazione del magico", "salto", "trova famiglio"}

from reference_library import normalize_reference_name, reference_is_trusted
from phb_2014_class_spell_lists import PHB_CLASS_SPELL_LISTS, PHB_CLASS_LIST_PAGES
from xgte_2014_class_spell_lists import XGTE_CLASS_SPELL_LISTS, XGTE_CLASS_LIST_PAGES
from srd_2014_spell_classes import SRD_SPELL_CLASSES

# Rules keyed by the owner's reviewed infusion records. The projection carries
# only eligibility metadata; no source paragraphs or generated cards.
INFUSION_RULES = {
    "anello ricarica incantesimi": ("ring", True), "arma migliorata": ("weapon", False),
    "arma splendente": ("weapon", True), "armatura a propulsione arcana": ("armor", True),
    "armatura della forza magica": ("armor", True), "armatura resistente": ("armor", True),
    "colpo ripetuto": ("ammunition", True), "difesa potenziata": ("defense", False),
    "elmo della consapevolezza": ("helmet", True), "focus arcano potenziato": ("focus", True),
    "mente acuta": ("armor_robe", False), "replicare un oggetto magico": ("replica", False),
    "ritorno dell arma": ("thrown", False), "scudo repellente": ("shield", True),
    "servo omuncolo": ("gem", False), "stivali del sentiero tortuoso": ("boots", True),
}
REPLICA_TABLES = {f"oggetti replicabili artefice di {level} livello" for level in (2, 6, 10, 14)}

def _infusion_record(row):
    attrs = row.get("attributes") or {}
    return row.get("reference_type") == "class_feature" and (attrs.get("tipo_privilegio") == "infusione_artefice" or attrs.get("tipo_contenuto") in ("infusione", "infusione_artefice"))

def _replica_table(row):
    return row.get("reference_type") == "other" and (row.get("attributes") or {}).get("tipo_contenuto") in ("tabella_repliche", "tabella_12") and re.match(r"oggetti replicabili", str(row.get("name", "")), re.I)



# Owner's exact Italian Tasha scan, physical pp.23–24 (printed 22–23).
# List entries and attunement are factual eligibility, not card descriptions.
# Retain the actual owner reference IDs and require matching scan provenance.
_TASHA_REPLICA_TABLES = {
    "ref_d2f6c80b03335af9a45f5bd35a5c2493": (2, 23, (
        ("Bacchetta dei segreti", False, "wand"), ("Bacchetta di individuazione del magico", False, "wand"),
        ("Borsa conservante", False, "bag"), ("Copricapo del respirare sott'acqua", False, "helmet"),
        ("Corda per scalare", False, "rope"), ("Giara alchemica", False, "jar"),
        ("Occhiali della notte", False, "glasses"), ("Pietre parlanti", False, "stones"))),
    "ref_e88493cf2a5453f4a237b1f199cb9853": (6, 23, (
        ("Anello del camminare sull'acqua", False, "ring"), ("Flauto incantatore", False, "flute"),
        ("Guanti ladreschi", False, "gloves"), ("Lanterna della rivelazione", False, "lantern"),
        ("Lenti dello charme", True, "glasses"), ("Mantello della manta", False, "cloak"),
        ("Mantello elfico", True, "cloak"), ("Stivali elfici", False, "boots"))),
    "ref_5d93ce10a4a05ec78b60df4b752f8ce1": (10, 23, (
        ("Anello del saltare", True, "ring"), ("Anello di scudo mentale", True, "ring"),
        ("Bracciali dell'arciere", True, "bracelet"), ("Cappello del camuffamento", True, "hat"),
        ("Collana dell'adattamento", True, "necklace"), ("Elmo della telepatia", True, "helmet"),
        ("Faretra di Ehlonna", False, "quiver"), ("Fascia dell'intelletto", True, "headband"),
        ("Fermaglio dello scudo", True, "brooch"), ("Flauto dei topi", True, "flute"),
        ("Guanti catturaproiettili", True, "gloves"), ("Guanti del nuotare e scalare", True, "gloves"),
        ("Guanti del potere orchesco", True, "gloves"), ("Lenti dell'aquila", True, "glasses"),
        ("Mantello della protezione", True, "cloak"), ("Medaglione dei pensieri", True, "necklace"),
        ("Pantofole del ragno", True, "slippers"), ("Stivali alati", True, "boots"),
        ("Stivali dell'inverno", True, "boots"), ("Stivali molleggiati", True, "boots"),
        ("Talismano della rimarginazione", True, "necklace"))),
    "ref_ed6ed9a436975b518b09cff60a790188": (14, 24, (
        ("Amuleto della salute", True, "necklace"), ("Anello della libertà di azione", True, "ring"),
        ("Anello dell'ariete", True, "ring"), ("Anello di protezione", True, "ring"),
        ("Bracciali della difesa", True, "bracelet"), ("Cintura della forza dei giganti delle colline", True, "belt"),
        ("Corno della distruzione", False, "horn"), ("Gemma della visione", True, "gem"),
        ("Manette dimensionali", False, "manacles"), ("Mantello del pipistrello", True, "cloak"),
        ("Stivali della levitazione", True, "boots"), ("Stivali della velocità", True, "boots"))),
}


def _reviewed_tasha_replica_table(row, edition):
    table = _TASHA_REPLICA_TABLES.get(row.get("id"))
    if edition != "2014" or not table or not _replica_table(row) or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    level, page, entries = table
    attrs = row.get("attributes") or {}
    count = attrs.get("numero_oggetti_tabella") or attrs.get("numero_voci")
    if count != len(entries) or normalize_reference_name(row.get("name", "")) != f"oggetti replicabili artefice di {level} livello":
        return None
    if not any(isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it"
               and ref.get("source_role") in ("owner_original_pdf_visual_verified", "owner_original_full_page_visual_verified")
               and ref.get("physical_sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
               and ref.get("physical_page_start") == ref.get("physical_page_end") == page
               for ref in row.get("source_refs") or []):
        return None
    source = {"title": "Calderone Omnicomprensivo di Tasha", "page": page - 1, "physicalPage": page, "edition": "2014", "verification": "owner_rule_visual_20270102"}
    return ([{"id": f"{row['id']}:{i}", "name": name, "level": level, "attune": attune,
              "target": material, "source": source, "kind": "verifiedTable"}
             for i, (name, attune, material) in enumerate(entries)],
            {"id": row["id"], "level": level, "expected": count, "available": len(entries), "complete": True, "source": source})


# Common magic items are an alternative to the table (Tasha printed p.22).
# Only trusted common-item metadata from this owner's 2014-system library is
# used. A missing mundane material doesn't block learning the rule, but does
# prevent applying it to an arbitrary object.
_COMMON_REPLICA_PREFIXES = {
    "abito": "robe", "amuleto": "necklace", "anello": "ring", "asta": "rod", "bacchetta": "wand", "bambola": "doll",
    "bastone": "staff", "boccale": "mug", "bottiglia": "bottle", "candela": "candle", "cappello": "hat", "chiave": "key",
    "ciondolo": "necklace", "corda": "rope", "corno": "horn", "dado": "die", "elmo": "helmet", "fodero": "sheath",
    "freccia": "ammunition_object", "gemma": "gem", "globo": "orb", "lanterna": "lantern", "libro": "book", "mantello": "cloak",
    "moneta": "coin", "munizione": "ammunition_object", "penna": "pen", "perla": "pearl", "pietra": "stone", "pipa": "pipe",
    "rubino": "gem", "serratura": "lock", "stivali": "boots", "vaso": "pot", "vessillo": "banner",
}


# Exact source-checked common items with additional material or attunement
# facts omitted by the generic library metadata; original owner Xanathar
# physical pp.137,139–140 and Eberron pp.277–280. Never apply the rule to
# a different record or source edition.
_COMMON_REPLICA_REVIEWED = {
    "ref_267c1a719ee95d6889a1b366e1dac714": ("amuleto del frammento oscuro", "xgte_2017_it", 137, "unverified", "class:warlock"),
    "ref_93f464d8a216519baf0a58cee75ec107": ("cappello della magia accademica", "xgte_2017_it", 139, "hat", "class:wizard"),
    "ref_2014c79816875a1990b1d1a5c6a9e243": ("rubino del mago della guerra", "xgte_2017_it", 140, "gem", "spellcaster"),
    "ref_e3316166cbcc57e18a8ec06e29b48e6a": ("ciondolo chiave", "erlw_2019_it", 277, "key", "mark:interdizione"),
    "ref_6a1f4f51a92954f4a9d15f99b280c081": ("fodero per bacchette", "erlw_2019_it", 278, "wand_sheath", "race:forgiato"),
    "ref_a390ec3e3fa358fab5e42a0842f362a5": ("lama da braccio", "erlw_2019_it", 279, "one_hand_melee", "race:forgiato"),
    "ref_31618bf0a28d5513af08158ef58c7b5c": ("penna dello scrivano", "erlw_2019_it", 279, "pen", "mark:scrittura"),
    "ref_6ef3d68eabb85948aa027df3454f9c68": ("arto protesico", "erlw_2019_it", 277, "prosthetic", None),
    "ref_481ed68170c151fb931d3e77efd65602": ("cornetto acustico", "xgte_2017_it", 139, "hearing_horn", None),
    "ref_91831a0fcbce5aa19f608aa44d637ac1": ("frammento magico", "erlw_2019_it", 278, "eberron_shard", None),
    "ref_68996b458cf95d5781e6deb34076950c": ("gettone della piuma", "erlw_2019_it", 278, "metal_disk", None),
    "ref_4daae20be37b53cfb45868ab88c6c287": ("occhio finto", "xgte_2017_it", 139, "prosthetic_eye", None),
    "ref_82e7b07cdced5aca8f4ee8473c238704": ("pratico borsello delle spezie di heward", "xgte_2017_it", 140, "pouch", None),
    "ref_89e78b9c7e2d5c7285c744328ac6116e": ("profumo ammaliante", "xgte_2017_it", 140, "perfume", None),
    "ref_f0371ef8cd805b5db7c5334d8ecbb013": ("stoffamutante", "erlw_2019_it", 280, "robe", None),
    "ref_e096388b1bb55c28a3256328a7b4081a": ("strumento musicale della scrittura", "xgte_2017_it", 140, "instrument", None),
    "ref_790bebb5bc7a53069f700df421221758": ("strumento musicale delle illusioni", "xgte_2017_it", 141, "instrument", None),
}


def _reviewed_common_replica_facts(row):
    facts = _COMMON_REPLICA_REVIEWED.get(row.get("id"))
    if not facts:
        return None
    name, logical, page, material, restriction = facts
    if normalize_reference_name(str(row.get("name", ""))) != name or not any(
            isinstance(ref, dict) and ref.get("logical_source_id") == logical and ref.get("page") == page
            and ref.get("ruleset") == "2014" and ref.get("source_status") == "active"
            for ref in row.get("source_refs") or []):
        return None
    return material, restriction


def _reviewed_tasha_common_tattoo_source(row, edition):
    known = {"ref_85c5cc3a7899b2a540ac8a805eea9f52": ("tatuaggio del miniaturista", 134),
             "ref_cb189b72cd91f5aae90c4a7b2051f8d7": ("tatuaggio della mascherata", 136)}.get(row.get("id"))
    if edition != "2014" or row.get("reference_type") != "magic_item" or not known:
        return None
    name, page = known
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(attrs.get("rarita") or "")) != "comune" or normalize_reference_name(str(attrs.get("sintonia") or "")) != "si":
        return None
    if any(isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it" and ref.get("source_role") == "original_pdf_magic_item_audit_complete"
           and ref.get("physical_sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
           and ref.get("physical_page_start") == ref.get("physical_page_end") == page for ref in row.get("source_refs") or []):
        return {"title": "Calderone Omnicomprensivo di Tasha", "page": page - 1, "physicalPage": page, "edition": "2014", "verification": "owner_rule_visual_20270102"}
    return None


def _common_replica(row, source, edition):
    attrs = row.get("attributes") or {}
    name = row.get("name", "")
    key = normalize_reference_name(name)
    rarity = normalize_reference_name(str(attrs.get("rarita") or attrs.get("rarity") or ""))
    kind = normalize_reference_name(str(attrs.get("tipo") or attrs.get("categoria") or ""))
    if (edition != "2014" or row.get("reference_type") != "magic_item" or rarity not in {"comune", "common"}
            or not source or source.get("edition") != "2014" or not key or not kind):
        return None
    # Guard both the verified item type and title; a generic imported type
    # must not accidentally admit a potion or spell scroll.
    if re.search(r"\b(pozione|pozioni|pergamena|pergamene|potion|potions|scroll|scrolls)\b", kind) or re.match(r"(?:pozione|pergamena|potion|scroll)\b", key):
        return None
    attune = normalize_reference_name(str(attrs.get("sintonia") if attrs.get("sintonia") is not None else ""))
    if attune in {"no", "false", "nessuna", "non richiesta", "non richiede sintonia"}:
        requires = False
    elif attune in {"si", "true", "richiede sintonia", "richiesta"}:
        requires = True
    else:
        return None
    explicit = {"bacchetta": "wand", "bastone": "staff", "armatura": "armor", "armatura scudo": "shield",
                "arma freccia": "ammunition_object", "arma qualsiasi munizione": "ammunition_object", "arma qualsiasi spada": "sword"}
    material = explicit.get(kind) or _COMMON_REPLICA_PREFIXES.get(key.split()[0]) or "unverified"
    facts = _reviewed_common_replica_facts(row)
    restriction = None
    if facts:
        material, restriction = facts
    return {"id": row["id"], "name": name, "level": 2, "attune": requires, "target": material,
            "source": source, "kind": "commonItem", "itemType": kind, **({"attunementRestriction": restriction} if requires and restriction else {})}



ARTISAN_TOOL_NAMES = {
    "scorte da alchimista", "scorte da calligrafo", "scorte da mescitore", "strumenti da calzolaio",
    "strumenti da cartografo", "strumenti da conciatore", "strumenti da costruttore", "strumenti da fabbro",
    "strumenti da falegname", "strumenti da gioielliere", "strumenti da intagliatore", "strumenti da inventore",
    "strumenti da pittore", "strumenti da soffiatore", "strumenti da tessitore", "strumenti da vasaio", "utensili da cuoco",
}
TOOL_ALIASES = {"scorte da calzolaio": "strumenti da calzolaio"}


# Legacy owner-import metadata predating the active ruleset marker. A verified
# record may have a checked original page without that newer marker. Require
# both a known 2014-system book and a full-content review role; a catalogue
# association, heading-only check or arbitrary filename is not enough.
_LEGACY_2014_SOURCES = {
    "scag_2015_it": ("Guida degli Avventurieri alla Costa della Spada", {"original_2015_book_and_official_errata_comparison"}),
    "vrgr_2021_it": ("Guida di Van Richten a Ravenloft", {"original_owner_pdf_visual_check"}),
    "ftod_2021_it": ("Il Tesoro dei Draghi di Fizban", {"Italian_owner_original_manual_visual_check"}),
    "dsotdq_2022_en": ("Dragonlance: Shadow of the Dragon Queen", {"owner_pdf_visual_checked", "official_original_English_prerequisite_and_mechanics_check", "original_owner_English_PDF_checked"}),
    "ps_sigil_2023_en": ("Planescape: Adventures in the Multiverse", {"original_pdf_page_checked"}),
    "bgg_2023_it": ("Bigby presenta: Gloria dei Giganti", {"Italian_original_owner_pdf_review"}),
    "sacc_2021_en": ("Strixhaven: A Curriculum of Chaos", {"original_book_page_checked"}),
    "bomt_2023_en": ("The Book of Many Things", {"original_pdf_text_verified"}),
    "egtw_2020_en": ("Explorer’s Guide to Wildemount", {"original_English_owner_PDF_direct_review"}),
    "tce_2020_it": ("Calderone Omnicomprensivo di Tasha", {"original_pdf_visual_verified_feat", "original_pdf_full_page_verified", "original_pdf_full_section_verified", "original_pdf_verified", "original_pdf_visual_section_verified", "original_pdf_full_rule_visual_verified", "original_pdf_verified_full_description", "owner_original_pdf_visual_full_text_verified", "original_pdf_full_section_visual_verified", "owner_original_pdf_full_page_visual_verified"}),
}


def _legacy_2014_source(record, ref, edition):
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature", "feat"):
        return None
    if ref.get("source_status") not in (None, "active"):
        return None
    if any(str(ref.get(key)).strip().casefold() not in ("2014", "5e 2014") for key in ("ruleset", "edition") if ref.get(key)):
        return None
    entry = _LEGACY_2014_SOURCES.get(ref.get("logical_source_id"))
    if not entry or ref.get("source_role") not in entry[1]:
        return None
    page = next((ref.get(key) for key in ("page", "physical_page_start", "page_start") if type(ref.get(key)) is int and ref[key] > 0), None)
    if page is None:
        return None
    return {"title": ref.get("source_title") or entry[0], "page": page, "edition": "2014"}


def _patron_heading_identity_source(record, edition):
    """Identify two reviewed legacy patron options, not verified spell tables.

    These original owner scans have separate page and book-identity records.
    A checked heading suffices for selecting a subclass, not for granting a
    spell or claiming its mechanics are source-reviewed.
    """
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature"):
        return None
    attrs = record.get("attributes") or {}
    parent = record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or ""
    subclass = record.get("name") if record.get("reference_type") == "subclass" else record.get("parent_subclass") or attrs.get("sottoclasse") or ""
    if normalize_reference_name(str(parent)) != "warlock":
        return None
    name = normalize_reference_name(str(subclass))
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014")
        for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    if name == "il non morto":
        for ref in refs:
            if (ref.get("logical_source_id") == "vrgr_2021_it"
                    and ref.get("source_role") == "owner_original_italian_scanned_manual"
                    and ref.get("sha256") == "7d8e6479f592df1630fc3abb02d3612a1d8514b3faff8d558288005185980209"
                    and ref.get("physical_page_start") == 30
                    and ref.get("physical_page_end") == 31
                    and ref.get("source_text_scope") == "section_headings_only"):
                return {"title": "Guida di Van Richten a Ravenloft", "page": 30, "edition": "2014", "verification": "heading_only"}
    if name == "l imperituro":
        for ref in refs:
            if (ref.get("source_role") not in ("owner_original_scan_visual_source_2014", "original_owner_pdf_visual_verified")
                    or ref.get("source_text_scope") not in ("heading_only", "headings_only")
                    or ref.get("sha256") != "a0fabb873bc91ad528f542400c4764b03d82ffa3f3b497491b240570d3ef2dc2"
                    or ref.get("physical_page_start") != 144
                    or ref.get("physical_page_end") not in (144, 145)):
                continue
            if any(identity.get("logical_source_id") == "scag_2015_it"
                   and identity.get("source_role") == "owner_original_source_identity_only"
                   and identity.get("physical_sha256") == ref["sha256"]
                   and identity.get("filename") == ref.get("filename") for identity in refs):
                return {"title": "Guida degli Avventurieri alla Costa della Spada", "page": 144, "edition": "2014", "verification": "heading_only"}
    return None


# Independently re-read the owner's exact Italian Tasha scan (SHA below),
# physical pages 72–73, printed pages 71–72. This is a narrow table review,
# not a blanket promotion of heading-only records or spell descriptions.
_TASHA_SORCERER_ORIGIN_TABLES = {
    "magia meccanica": ("anima meccanica", 71, 72, {
        1: ["Allarme", "Protezione dal Bene e dal Male"],
        3: ["Aiuto", "Ristorare Inferiore"],
        5: ["Dissolvi Magie", "Protezione dall'Energia"],
        7: ["Evoca Costrutto", "Libertà di Movimento"],
        9: ["Muro di Forza", "Ristorare Superiore"],
    }),
    "incantesimi psionici": ("mente aberrante", 73, 73, {
        1: ["Braccia di Hadar", "Sussurri Dissonanti"],
        3: ["Calmare Emozioni", "Individuazione dei Pensieri"],
        5: ["Fame di Hadar", "Inviare"],
        7: ["Evoca Aberrazione", "Tentacoli Neri di Evard"],
        9: ["Legame Telepatico di Rary", "Telecinesi"],
    }),
}


def _reviewed_sorcerer_table_source(record, edition):
    if edition != "2014" or record.get("reference_type") != "class_feature":
        return None
    attrs = record.get("attributes") or {}
    parent = record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or ""
    subclass = record.get("parent_subclass") or attrs.get("sottoclasse_genitore") or attrs.get("sottoclasse") or ""
    name = normalize_reference_name(str(record.get("name", "")))
    table = _TASHA_SORCERER_ORIGIN_TABLES.get(name)
    if not table or normalize_reference_name(str(parent)) != "stregone" or normalize_reference_name(str(subclass)) != table[0] or str(record.get("level") or attrs.get("livello")) != "1":
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    if not any(r.get("sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
               and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf"
               and r.get("source_role") == "original_owner_Italian_PDF_visual_verified"
               and r.get("physical_page_start") == table[1] and r.get("physical_page_end") == table[1]
               for r in refs):
        return None
    return {"title": "Calderone Omnicomprensivo di Tasha", "page": table[2], "printedPage": table[2] - 1,
            "edition": "2014", "verification": "owner_table_visual_20261231"}


# Spell cards linked by reviewed subclass tables lacked the newer active flag
# despite a full original review. Re-read the same owner scan on physical
# pages 107, 110, 111 and 115; accept only exact names, levels and source identity.
_TASHA_ORIGIN_SPELLS = {
    "evoca aberrazione": (4, 107, 108, "original_pdf_full_spell_visual_verified"),
    "evoca costrutto": (4, 110, 110, "original_pdf_full_spell_visual_verified"),
    "evoca folletto": (3, 111, 111, "original_pdf_full_spell_visual_verified"),
    "scheggia della mente": (0, 115, 115, "original_pdf_full_spell_checked"),
}


def _reviewed_tasha_origin_spell_source(record, edition):
    if edition != "2014" or record.get("reference_type") != "spell":
        return None
    attrs = record.get("attributes") or {}
    name = normalize_reference_name(str(record.get("name", "")))
    entry = _TASHA_ORIGIN_SPELLS.get(name)
    if not entry or str(attrs.get("livello")) != str(entry[0]) or normalize_reference_name(str(attrs.get("tempo_lancio", ""))) != "1 azione":
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    if not any(r.get("physical_sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
               and r.get("logical_source_id") == "tce_2020_it"
               and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf"
               and r.get("source_role") == entry[3] and r.get("physical_page_start") == entry[1]
               and r.get("physical_page_end") == entry[2]
               for r in refs):
        return None
    return {"title": "Calderone Omnicomprensivo di Tasha", "page": entry[1], "printedPage": entry[1] - 1,
            "edition": "2014", "verification": "owner_spell_visual_20261231"}


# Independently re-read the owner's exact Tasha tables: physical 37 and 40.
_TASHA_DRUID_CIRCLE_TABLES = {
    "incantesimi del circolo della fiamma": ("circolo della fiamma", 37, 37, 37, {
        2: ["Cura Ferite", "Mani Brucianti"],
        3: ["Raggio Rovente", "Sfera Infuocata"],
        5: ["Crescita Vegetale", "Rinascita"],
        7: ["Aura di Vita", "Scudo di Fuoco"],
        9: ["Colpo Infuocato", "Cura Ferite di Massa"],
    }),
    "incantesimi del circolo delle spore": ("circolo delle spore", 39, 40, 40, {
        3: ["Cecità/Sordità", "Riposo Inviolato"],
        5: ["Animare Morti", "Forma Gassosa"],
        7: ["Confusione", "Inaridire"],
        9: ["Contagio", "Nube Mortale"],
    }),
}


def _reviewed_druid_circle_table_source(record, edition):
    if edition != "2014" or record.get("reference_type") != "class_feature":
        return None
    attrs = record.get("attributes") or {}
    parent = record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or ""
    subclass = record.get("parent_subclass") or attrs.get("sottoclasse_genitore") or attrs.get("sottoclasse") or ""
    table = _TASHA_DRUID_CIRCLE_TABLES.get(normalize_reference_name(str(record.get("name", ""))))
    if not table or normalize_reference_name(str(parent)) != "druido" or normalize_reference_name(str(subclass)) != table[0] or str(record.get("level") or attrs.get("livello")) != "2":
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    if not any(r.get("sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
               and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf"
               and r.get("source_role") == "original_owner_pdf_visual_verified"
               and r.get("physical_page_start") == table[1] and r.get("physical_page_end") == table[2]
               for r in refs):
        return None
    return {"title": "Calderone Omnicomprensivo di Tasha", "page": table[3], "printedPage": table[3] - 1,
            "edition": "2014", "verification": "owner_table_visual_20261231"}



# Original owner scan, physical pages 66–69, independently read. Scope is
# this subclass identity and the three explicit spell-grant rows only.
_TASHA_RANGER_TABLES = {
    "magia del custode degli sciami": ("custode degli sciami", 3, 67, {3: ["Luminescenza", "Mano Magica"], 5: ["Ragnatela"], 9: ["Forma Gassosa"], 13: ["Occhio Arcano"], 17: ["Piaga degli Insetti"]}),
    "magia del viandante fatato": ("viandante fatato", 3, 68, {3: ["Charme su Persone"], 5: ["Passo Velato"], 9: ["Dissolvi Magie"], 13: ["Porta Dimensionale"], 17: ["Fuorviare"]}),
    "rinforzi fatati": ("viandante fatato", 11, 69, {11: ["Evoca Folletto"]}),
}


def _reviewed_ranger_source(record, edition):
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature"):
        return None
    attrs = record.get("attributes") or {}
    parent = normalize_reference_name(str(record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or ""))
    name = normalize_reference_name(str(record.get("name", "")))
    sub = normalize_reference_name(str(record.get("parent_subclass") or attrs.get("sottoclasse") or attrs.get("sottoclasse_genitore") or ""))
    if parent not in ("ranger", "esploratore"):
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    def exact(r, role, start, end):
        return (r.get("sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
                and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf" and r.get("source_role") == role
                and r.get("physical_page_start") == start and r.get("physical_page_end") == end)
    if record.get("reference_type") == "subclass":
        if name == "custode degli sciami" and any(exact(r, "owner_scan_original_visual_rules_audit", 66, 68) for r in refs):
            return {"title": "Calderone Omnicomprensivo di Tasha", "page": 66, "printedPage": 65, "edition": "2014", "verification": "heading_only"}
        return None
    table = _TASHA_RANGER_TABLES.get(name)
    mechanics = {
        "colpi terribili": ("viandante fatato", 3, 68),
        "fascino ultraterreno": ("viandante fatato", 3, 68),
        "schiusa seducente": ("viandante fatato", 7, 68),  # imported typo; printed heading Scambio Seducente
        "scambio seducente": ("viandante fatato", 7, 68),
        "viandante velato": ("viandante fatato", 15, 69),
        "sciame riunito": ("custode degli sciami", 3, 67),
        "dispersione brulicante": ("custode degli sciami", 15, 67),
    }
    entry = table or mechanics.get(name)
    if not entry or sub != entry[0] or str(record.get("level") or attrs.get("livello")) != str(entry[1]):
        return None
    if not any(exact(r, "original_owner_Italian_PDF_image_review", entry[2], entry[2]) for r in refs):
        return None
    return {"title": "Calderone Omnicomprensivo di Tasha", "page": entry[2], "printedPage": entry[2] - 1,
            "edition": "2014", "verification": "owner_table_visual_20261231" if table else "owner_rule_visual_20261231"}


# Independent review of the owner's Fizban scan, physical pages 16–17.
# Restrict projection to the exact source identity and named rule rows.
def _reviewed_drake_source(record, edition):
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature"):
        return None
    attrs = record.get("attributes") or {}
    parent = normalize_reference_name(str(record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or ""))
    name = normalize_reference_name(str(record.get("name", "")))
    sub = normalize_reference_name(str(record.get("parent_subclass") or attrs.get("sottoclasse") or attrs.get("sottoclasse_genitore") or ""))
    if parent not in ("ranger", "esploratore"):
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None

    def exact(r, role, start, end):
        return (r.get("sha256") == "f844e50d4c69ba2989bd7e221bbe70038e0a56f25cc3eada1825933ce0d4547a"
                and r.get("filename") == "950799222-D-D-5e-Il-Tesoro-dei-Draghi-di-Fizban.pdf"
                and r.get("source_role") == role
                and r.get("physical_page_start") == start and r.get("physical_page_end") == end)
    if record.get("reference_type") == "subclass":
        if name == "guardiano dei draghi" and any(exact(r, "owner_original_italian_scanned_manual", 16, 17) for r in refs):
            return {"title": "Il Tesoro dei Draghi di Fizban", "page": 16, "edition": "2014", "verification": "heading_only"}
        return None
    features = {"dono draconico": (3, 16), "compagno drago": (3, 16),
                "legame di zanna e scaglia": (7, 17), "soffio del drago (guardiano)": (11, 17),
                "soffio del drago guardiano": (11, 17), "legame perfezionato": (15, 17)}
    entry = features.get(name)
    if sub != "guardiano dei draghi" or not entry or str(record.get("level") or attrs.get("livello")) != str(entry[0]):
        return None
    if not any(exact(r, "Italian_owner_original_manual_visual_check", entry[1], entry[1]) for r in refs):
        return None
    return {"title": "Il Tesoro dei Draghi di Fizban", "page": entry[1],
            "edition": "2014", "verification": "owner_rule_visual_20261231"}

# Independent review: owner Tasha scan physical 57–59 and owner PHB
# physical 93–94. Only the exact existing imported rule identities are
# projected; no broad certification of unrelated heading-only sources.
def _reviewed_monk_source(record, edition):
    if edition != "2014" or record.get("reference_type") != "class_feature":
        return None
    attrs = record.get("attributes") or {}
    parent = normalize_reference_name(str(record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or ""))
    sub = normalize_reference_name(str(record.get("parent_subclass") or attrs.get("sottoclasse") or attrs.get("sottoclasse_genitore") or ""))
    name = normalize_reference_name(str(record.get("name", "")))
    level = str(record.get("level") or attrs.get("livello"))
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if parent != "monaco" or any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    astral = {
        "ref_7b2d1c174d275f76bf6bbb429ae6682d": ("braccia del se astrale", "3", 57, 57),
        "ref_9ba4f9d27ccf48193c99bb33a9923640": ("volto del se astrale", "6", 58, 58),
        "ref_089a1df462a082618a61a8e98e03d4e9": ("corpo del se astrale", "11", 58, 58),
        "ref_65bbd711da2257036baa2951a6466e58": ("se astrale risvegliato", "17", 58, 58),
    }
    entry = astral.get(record.get("id"))
    if sub == "via del se astrale" and entry and (name, level) == entry[:2]:
        legacy_arms = entry[1] == "3" and any(r.get("page") == 57 and r.get("filename") ==
                                               "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf" for r in refs)
        exact = any(r.get("sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
                    and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf"
                    and r.get("source_role") == "original_owner_PDF_visual_verified"
                    and r.get("physical_page_start") == entry[2] and r.get("physical_page_end") == entry[3] for r in refs)
        if legacy_arms or exact:
            return {"title": "Calderone Omnicomprensivo di Tasha", "page": entry[2],
                    "printedPage": entry[2] - 1, "edition": "2014", "verification": "owner_rule_visual_20261231"}
        return None
    elemental = {
        "ref_2809bc20d2ad8858d5ec30316debfed0": ("discepolo degli elementi", "3", 199, 93),
        "ref_5fe769467d694fb000c14b971246a750": ("disciplina elementale aggiuntiva 11 livello", "11", 201, 93),
        "ref_6ea0e58ad45c9df37be2e044b3ab1789": ("disciplina elementale aggiuntiva 6 livello", "6", 200, 93),
        "ref_1b31c12be126784ff2d84cb7f7ca0941": ("disciplina elementale aggiuntiva 17 livello", "17", 201, 93),
        "ref_f7ae796187ff5d3a2bdead465145d238": ("sintonia elementale", "3", 200, 94),
    }
    entry = elemental.get(record.get("id"))
    if sub != "via dei quattro elementi" or not entry or (name, level) != entry[:2]:
        return None
    spanish = any(r.get("sha256") == "22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad"
                  and r.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf"
                  and r.get("source_role") == "Spanish_2014_original_PHB_source_checked"
                  and r.get("physical_page_start") == entry[2] and r.get("physical_page_end") == entry[2] for r in refs)
    owner_association = any(r.get("ruleset") == "2014" and r.get("logical_source_id") == "phb_2014_it"
                            and r.get("source_key") == "Manuale_del_giocatore__1787259882002.pdf"
                            and r.get("source_role") == "catalog_association_only" for r in refs)
    if spanish and owner_association:
        return {"title": "Manuale del Giocatore", "page": entry[3], "edition": "2014",
                "verification": "owner_rule_visual_20261231"}
    return None


# Exact identities independently compared with the owner's Tasha and Fizban pages.
def _reviewed_mercy_dragon_source(record, edition):
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature"):
        return None
    attrs = record.get("attributes") or {}
    parent = normalize_reference_name(str(record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or ""))
    if parent != "monaco":
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    identities = {
        "ref_c294b2212531249ac43be29737be32fc": ("Via della Misericordia", "", 0, 59, 60, "mercy"),
        "ref_e061d7bd9665418e49e87e28587f70d7": ("Via del Drago Ascendente", "", 0, 14, 15, "dragon"),
        "ref_d63c204ace839ccd92b46c9c0f808294": ("Raffica di Guarigione e Dolore", "Via della Misericordia", 11, 60, 60, "mercy"),
        "ref_a25b6df1c785912416f0172b1444b717": ("Mano della Misericordia Suprema", "Via della Misericordia", 17, 60, 60, "mercy"),
        "ref_3a02c84573e424380b7800ad0fb7f2fd": ("Mano del Dolore", "Via della Misericordia", 3, 59, 59, "mercy"),
        "ref_9ceb223509c17ef51d65456b6dce7758": ("Mano Guaritrice", "Via della Misericordia", 3, 59, 59, "mercy"),
        "ref_f50b8071636efe64bb07d8fa6c8343f9": ("Strumenti di Misericordia", "Via della Misericordia", 3, 59, 59, "mercy"),
        "ref_f1401c17a19d6f6530464bc865472040": ("Tocco del Medico", "Via della Misericordia", 6, 59, 59, "mercy"),
        "ref_c294de101026b9c8c2f9e8941412aa69": ("Aspetto del Dragone", "Via del Drago Ascendente", 11, 15, 15, "dragon"),
        "ref_c6c9bcee8561309e8f8b575a7400ee78": ("Aspetto Ascendente", "Via del Drago Ascendente", 17, 15, 15, "dragon"),
        "ref_ea2d0815dd1ba4c7097477bcb5ccf341": ("Discepolo Draconico", "Via del Drago Ascendente", 3, 14, 14, "dragon"),
        "ref_e5ee5768393ebbd73b8fc22c17c93581": ("Soffio del Drago (Monaco)", "Via del Drago Ascendente", 3, 14, 14, "dragon"),
        "ref_9ae33095de205f8f2cd3d00bb2eea268": ("Ali Spiegate", "Via del Drago Ascendente", 6, 14, 14, "dragon"),
    }
    value = identities.get(record.get("id"))
    if not value:
        return None
    name, sub, level, start, end, kind = value
    heading = level == 0
    if normalize_reference_name(str(record.get("name", ""))) != normalize_reference_name(name):
        return None
    if heading != (record.get("reference_type") == "subclass"):
        return None
    if not heading and (normalize_reference_name(str(record.get("parent_subclass") or attrs.get("sottoclasse") or attrs.get("sottoclasse_genitore") or "")) != normalize_reference_name(sub)
                        or str(record.get("level") or attrs.get("livello")) != str(level)):
        return None
    if kind == "mercy":
        sha, filename, title = "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "Calderone-Omnicomprensivo-di-TASHA.pdf", "Calderone Omnicomprensivo di Tasha"
        role = "owner_scan_original_visual_rules_audit" if heading else "original_owner_PDF_visual_verified"
    else:
        sha, filename, title = "f844e50d4c69ba2989bd7e221bbe70038e0a56f25cc3eada1825933ce0d4547a", "950799222-D-D-5e-Il-Tesoro-dei-Draghi-di-Fizban.pdf", "Il Tesoro dei Draghi di Fizban"
        role = "owner_original_italian_scanned_manual" if heading else "Italian_owner_original_manual_visual_check"
    if not any(r.get("sha256") == sha and r.get("filename") == filename and r.get("source_role") == role
               and r.get("physical_page_start") == start and r.get("physical_page_end") == end for r in refs):
        return None
    return {"title": title, "page": start, "edition": "2014", "verification": "heading_only" if heading else "owner_rule_visual_20261231"}


# Independently reviewed owner Tasha scan, physical pages 61–64.
_TASHA_PALADIN_TABLES = {
    "ref_c8bf3eceffdd5ea59b3d02bb65c3b3fb": {
        3: ("Allarme", "Individuazione del Magico"), 5: ("Bagliore Lunare", "Vedere Invisibilità"),
        9: ("Controincantesimo", "Anti-Individuazione"), 13: ("Aura di Purezza", "Esilio"), 17: ("Blocca Mostri", "Scrutare")},
    "ref_7a2d9229e6300f010074b26009314c67": {
        3: ("Dardo Tracciante", "Eroismo"), 5: ("Caratteristica Potenziata", "Arma Magica"),
        9: ("Velocità", "Protezione dall'Energia"), 13: ("Compulsione", "Libertà di Movimento"), 17: ("Comunione", "Colpo Infuocato")},
}


def _reviewed_tasha_paladin_source(record, edition):
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature"):
        return None
    attrs = record.get("attributes") or {}
    if normalize_reference_name(str(record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or "")) != "paladino":
        return None
    identities = {
        "ref_954c9b9f24b4c89893cc5d1c74872e38": ("Giuramento delle Sentinelle", "", 0, 61, 62, False),
        "ref_9054f1cbf0bf223f70e94ce5ae4acc68": ("Giuramento di Gloria", "", 0, 63, 64, False),
        "ref_c35705d394c6e99c418d1765f1ddc6fe": ("Punizione Solerte", "Giuramento delle Sentinelle", 15, 62, 62, False),
        "ref_c23c424fbe6c51d7a01e33ae027f8c46": ("Baluardo dei Mortali", "Giuramento delle Sentinelle", 20, 62, 62, True),
        "ref_aee98f5e0b09533bb2d129aae19a6378": ("Incanalare Divinità (Giuramento delle Sentinelle)", "Giuramento delle Sentinelle", 3, 62, 62, True),
        "ref_c8bf3eceffdd5ea59b3d02bb65c3b3fb": ("Incantesimi di Giuramento (Sentinelle)", "Giuramento delle Sentinelle", 3, 62, 62, True),
        "ref_d104d16ff7285cc2a01aa68e42b7a78f": ("Aura della Sentinella", "Giuramento delle Sentinelle", 7, 62, 62, True),
        "ref_8861423a13fda902a03a451cffe42a2b": ("Aura delle Sentinelle", "Giuramento delle Sentinelle", 7, 62, 62, False),
        "ref_1a469e22dfdb954a8b21eb4fe3e80c8f": ("Difesa Gloriosa", "Giuramento di Gloria", 15, 64, 64, False),
        "ref_f798f748c7de5f66bc2167a86be992bf": ("Leggenda Vivente", "Giuramento di Gloria", 20, 64, 64, True),
        "ref_ddc5854a0ca4b768398283a4a907d896": ("Incanalare Divinità: Atleta Impareggiabile", "Giuramento di Gloria", 3, 63, 63, False),
        "ref_61df05c34d27ecb81e4f4cbc510e27cb": ("Incanalare Divinità: Punizione Ispiratrice", "Giuramento di Gloria", 3, 63, 63, False),
        "ref_7a2d9229e6300f010074b26009314c67": ("Incantesimi del Giuramento di Gloria", "Giuramento di Gloria", 3, 63, 63, False),
        "ref_117d293c00098282a12368111f2ac7e4": ("Aura di Alacrità", "Giuramento di Gloria", 7, 63, 63, False),
    }
    entry = identities.get(record.get("id"))
    if not entry:
        return None
    name, sub, level, start, end, legacy = entry
    heading = level == 0
    if normalize_reference_name(str(record.get("name", ""))) != normalize_reference_name(name) or heading != (record.get("reference_type") == "subclass"):
        return None
    if not heading and (normalize_reference_name(str(record.get("parent_subclass") or attrs.get("sottoclasse") or attrs.get("sottoclasse_genitore") or "")) != normalize_reference_name(sub)
                        or str(record.get("level") or attrs.get("livello")) != str(level)):
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    role = "owner_scan_original_visual_rules_audit" if heading else "Italian_owner_original_manual_visual_check"
    if not any((r.get("sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
                and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf" and r.get("source_role") == role
                and r.get("physical_page_start") == start and r.get("physical_page_end") == end)
               or (legacy and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf" and r.get("page") == start)
               for r in refs):
        return None
    return {"title": "Calderone Omnicomprensivo di Tasha", "page": start, "edition": "2014", "verification": "heading_only" if heading else "owner_rule_visual_20261231"}


# Independently reviewed owner Dragonlance original, pages 36–37.
_LUNAR_SPELLS = {
    1: ("Scudo", "Raggio di Infermità", "Spruzzo Colorato"),
    3: ("Ristorare Inferiore", "Cecità/Sordità", "Alterare Se Stesso"),
    5: ("Dissolvi Magie", "Tocco del Vampiro", "Destriero Fantomatico"),
    7: ("Interdizione alla Morte", "Confusione", "Terreno Illusorio"),
    9: ("Legame Telepatico di Rary", "Blocca Mostri", "Fuorviare"),
}


def _reviewed_lunar_source(record, edition):
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature"):
        return None
    attrs = record.get("attributes") or {}
    if normalize_reference_name(str(record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or "")) != "stregone":
        return None
    identities = {
        "ref_dfe222796b0845ceddc1c1672dc1a122": ("Stregoneria Lunare", 0, 36, 37),
        "ref_5f3b3e74ba21d5c7c1c003999d4cd28b": ("Fuoco Lunare", 1, 36, 36),
        "ref_2175fa1b80537bb0803e1dce406f39fa": ("Incarnazione Lunare", 1, 36, 36),
        "ref_a4380f658fea8229b5202005db79cf64": ("Potenziamento Lunare", 14, 37, 37),
        "ref_fdf3284ac87c6a7ea55095ba7fd7e933": ("Fenomeno Lunare", 18, 37, 37),
        "ref_aed0ea0c7a97d16abf95273139ac397b": ("Crescente e Calante", 6, 37, 37),
        "ref_c5cce3a884124a3a09a0086c558402f8": ("Doni Lunari", 6, 36, 36),
    }
    entry = identities.get(record.get("id"))
    if not entry:
        return None
    name, level, start, end = entry
    heading = level == 0
    if normalize_reference_name(str(record.get("name", ""))) != normalize_reference_name(name) or heading != (record.get("reference_type") == "subclass"):
        return None
    if not heading and (normalize_reference_name(str(record.get("parent_subclass") or attrs.get("sottoclasse") or attrs.get("sottoclasse_genitore") or "")) != "stregoneria lunare"
                        or str(record.get("level") or attrs.get("livello")) != str(level)):
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    role = "owner_original_English_Dragonlance_visual_verified" if heading else "original_owner_English_PDF_checked"
    if not any(r.get("sha256") == "d867631c2344fbc8b1274478f01ad64e2f22989bf340b6b5ed8e001e63ce53a8"
               and r.get("filename") == "682072052-5e-DnD-Dragonlance-Shadow-of-the-Dragon-Queen-Mong-IcYPD5.pdf"
               and r.get("source_role") == role and r.get("physical_page_start") == start and r.get("physical_page_end") == end for r in refs):
        return None
    return {"title": "Dragonlance: Shadow of the Dragon Queen", "page": start, "edition": "2014", "verification": "heading_only" if heading else "owner_rule_visual_20261231"}


# Reviewed Italian Ravenloft owner scan physical 28–29.
def _reviewed_spirits_source(record, edition):
    if edition != "2014" or record.get("reference_type") not in ("subclass", "class_feature"):
        return None
    attrs = record.get("attributes") or {}
    if normalize_reference_name(str(record.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe") or "")) != "bardo":
        return None
    identities = {
        "ref_4a6d6854da15887a73a2eb92067d65f7": ("Collegio degli Spiriti", 0, 28, 29),
        "ref_05c90eba642deaebb025365d78d5b238": ("Sessione Spiritica", 6, 29, 29),
        "ref_0995bcc1019f9b404af5264c54c5aab9": ("Racconti dall'Aldilà", 3, 28, 28),
        "ref_2d4bffa49e12592082bcdee4a6f8a6f4": ("Connessione Mistica", 14, 29, 29),
        "ref_36405e1d41019559eca829559b482eec": ("Sussurri Guida", 3, 28, 28),
        "ref_934db036348430f37fc42741953ea4c3": ("Focus Spirituale", 3, 28, 28),
    }
    entry = identities.get(record.get("id"))
    if not entry:
        return None
    name, level, start, end = entry
    heading = level == 0
    if normalize_reference_name(str(record.get("name", ""))) != normalize_reference_name(name) or heading != (record.get("reference_type") == "subclass"):
        return None
    if not heading and (normalize_reference_name(str(record.get("parent_subclass") or attrs.get("sottoclasse") or attrs.get("sottoclasse_genitore") or "")) != "collegio degli spiriti"
                        or str(record.get("level") or attrs.get("livello")) != str(level)):
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(
        str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)
    ) for r in refs):
        return None
    role = "owner_original_italian_scanned_manual" if heading else "original_owner_pdf_visual_check"
    if not any(r.get("filename") == "667440680-Guida-Di-Von-Richten-a-Ravenloft.pdf"
               and r.get("logical_source_id") == "vrgr_2021_it" and r.get("source_role") == role
               and r.get("physical_page_start") == start and r.get("physical_page_end") == end
               and (not heading or r.get("sha256") == "7d8e6479f592df1630fc3abb02d3612a1d8514b3faff8d558288005185980209") for r in refs):
        return None
    return {"title": "Guida di Van Richten a Ravenloft", "page": start, "edition": "2014", "verification": "heading_only" if heading else "owner_rule_visual_20261231"}


# The owner scan has duplicate spread pages; its printed and physical page
# numbers differ from the original English metadata. These exact records were
# reviewed at Italian printed pages 129–130 (physical 131–132) and 132 (135).
_SCAG_MASTERMIND = {
    "ref_scag_2015_master_of_intrigue": "Maestro di Intrighi",
    "ref_scag_2015_master_of_tactics": "Maestro di Tattiche",
    "ref_scag_2015_insightful_manipulator": "Manipolatore Intuitivo",
    "ref_scag_2015_misdirection": "Fuorviare",
    "ref_scag_2015_soul_of_deceit": "Anima Ingannevole",
}
_SCAG_BLADESINGER = {"ref_scag_2015_training_in_war_and_song", "ref_scag_2015_bladesong", "ref_scag_2015_extra_attack", "ref_scag_2015_song_of_defense", "ref_scag_2015_song_of_victory"}
_SCAG_MASTER_ID = "ref_scag_2015_mastermind"
_SCAG_BLADE_ID = "ref_scag_2015_bladesinging"


def _scag_variant_source(record, edition):
    rid = record.get("id")
    master = rid == _SCAG_MASTER_ID or rid in _SCAG_MASTERMIND
    blade = rid == _SCAG_BLADE_ID or rid in _SCAG_BLADESINGER
    if edition != "2014" or not (master or blade):
        return None
    subclass = rid in (_SCAG_MASTER_ID, _SCAG_BLADE_ID)
    if record.get("reference_type") != ("subclass" if subclass else "class_feature"):
        return None
    expected_parent = "ladro" if master else "mago"
    expected_name = "maestro degli intrighi" if master else "cantore della lama"
    attrs = record.get("attributes") or {}
    parent = record.get("parent_class") or attrs.get("classe") or ""
    name = record.get("name") if subclass else record.get("parent_subclass") or attrs.get("sottoclasse") or ""
    if normalize_reference_name(parent) != expected_parent or normalize_reference_name(name) != expected_name:
        return None
    refs = [r for r in record.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or any(str(r[k]).strip().casefold() not in ("2014", "5e 2014") for k in ("edition", "ruleset") if r.get(k)) for r in refs):
        return None
    role = "original_SCAG_2015_rules_publicly_compared" if subclass else "original_2015_book_and_official_errata_comparison"
    if not any(r.get("filename") == "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf" and r.get("logical_source_id") == "scag_2015_it" and r.get("source_role") == role and r.get("page") in ((135,) if master else (141, 142)) for r in refs):
        return None
    return {"title": "Guida degli Avventurieri alla Costa della Spada", "page": 129 if master else 132, "edition": "2014", "verification": "owner_rule_visual_20261231", "physicalPage": 131 if master else 135}


def _reviewed_scribes_subclass_source(record, edition):
    if edition != "2014" or record.get("id") != "ref_a70790055669c934020a1d435c5fdcd6" or record.get("reference_type") != "subclass" or normalize_reference_name(str(record.get("name", ""))) != "ordine degli scribi" or normalize_reference_name(str(record.get("parent_class", ""))) != "mago" or record.get("review_status") != "verified" or not reference_is_trusted(record):
        return None
    for ref in record.get("source_refs") or []:
        if isinstance(ref, dict) and ref.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf" and ref.get("sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e" and ref.get("source_role") == "owner_scan_original_visual_rules_audit" and ref.get("source_text_scope") == "headings_only" and ref.get("physical_page_start") == 54 and ref.get("physical_page_end") == 56 and ref.get("source_status") in (None, "active") and ref.get("ruleset") in (None, "2014"):
            return {"title": "Calderone Omnicomprensivo di Tasha", "page": 53, "physicalPage": 54, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


def _reviewed_svirfneblin_feat_source(record, edition):
    if edition != "2014" or record.get("id") != "ref_2f501a607edcbd4294910a57a54383ec" or record.get("reference_type") != "feat" or normalize_reference_name(str(record.get("name", ""))) != "magia degli svirfneblin" or record.get("review_status") != "verified" or not reference_is_trusted(record):
        return None
    if any(isinstance(ref, dict) and ref.get("filename") == "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf" and ref.get("logical_source_id") == "scag_2015_it" and ref.get("source_role") == "SCAG_2015_feat_cross_publication_link" and ref.get("original_english_title") == "Svirfneblin Magic" and ref.get("page") == 115 and ref.get("source_status") in (None, "active") and ref.get("ruleset") in (None, "2014") for ref in record.get("source_refs") or []):
        return {"title": "Guida degli Avventurieri alla Costa della Spada", "page": 115, "physicalPage": 117, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Independently checked owner originals: SCAG scanned spreads, DMG Italian
# p97, and Wildemount English printed pp183–185. These are provenance repairs,
# not a declaration that all the subclass mechanics are automated.
_SCAG_LAST_SUBCLASSES = {
    "ref_e3841225796c39ce6d323e1b39d9b03f": ("cavaliere dei draghi purpurei", "guerriero", 130, 131, 128),
    "ref_6a8c578397d70fd327e2bf83fc9d7ec2": ("dominio dell arcano", "chierico", 127, 128, 125),
    "ref_ada93c2990d62e14d719070ec0ac99ad": ("cammino della furia combattente", "barbaro", 123, 124, 121),
    "ref_4fcd724900afea2c9b15d67bba035429": ("giuramento della corona", "paladino", 138, 139, 136),
    "ref_954d19c5221d4159881f6fd7e889a751": ("via della lunga morte", "monaco", 136, 137, 134),
}
# name, parent, subclass, level, physical page, printed page, exact role
_SCAG_LAST_FEATURES = {
    "ref_ed0b3b688f07fcf2795711c1b9d617c3": ("incanalare divinita sovvertire l andamento", "paladino", "giuramento della corona", 3, 139, 137, "original_owner_pdf_visual_verified"),
    "ref_e4dd503f13721774708012941c3497c7": ("armatura della furia combattente", "barbaro", "cammino della furia combattente", 3, 123, 121, "manuale_originale_italiano_verificato_visivamente"),
    "ref_391639b815a8ae21d7d37549a24a1956": ("iniziato arcano", "chierico", "dominio dell arcano", 1, 127, 125, "original_owner_pdf_visual_verified"),
    "ref_3fa8d1e10183aad3d6c5bb6eafa4e6d4": ("incanalare divinita sfida del campione", "paladino", "giuramento della corona", 3, 139, 137, "original_owner_pdf_visual_verified"),
    "ref_4701da1e7385094da60aecaeef799f80": ("tocco della lunga morte", "monaco", "via della lunga morte", 17, 137, 135, "original_owner_pdf_visual_verified"),
    "ref_26f58e34cda55fcce685da821e97859b": ("baluardo draghi purpurei", "guerriero", "cavaliere dei draghi purpurei", 15, 130, 128, "manuale_originale_italiano_verificato_visivamente"),
    "ref_6c64291f3d5426d5e795eda795755299": ("campione esemplare", "paladino", "giuramento della corona", 20, 139, 137, "original_owner_pdf_visual_verified"),
    "ref_9f1cffbf0d7907693c805ba6cd8b5202": ("grido di incoraggiamento", "guerriero", "cavaliere dei draghi purpurei", 3, 130, 128, "manuale_originale_italiano_verificato_visivamente"),
    "ref_a0fe9f6b0bb6c6ffc29828c235d15908": ("incantesimi potenti arcano", "chierico", "dominio dell arcano", 8, 128, 126, "original_owner_pdf_visual_verified"),
    "ref_4d867ff2c93ef9644ff1600a52dfe992": ("inviato reale", "guerriero", "cavaliere dei draghi purpurei", 7, 130, 128, "manuale_originale_italiano_verificato_visivamente"),
    "ref_b88487905f7cad15df9c1097eaf8ae0a": ("carica della furia combattente", "barbaro", "cammino della furia combattente", 10, 123, 121, "manuale_originale_italiano_verificato_visivamente"),
    "ref_c1bb5ab82332e41724cea52fb9a032b1": ("affiliazione divina", "paladino", "giuramento della corona", 7, 139, 137, "original_owner_pdf_visual_verified"),
    "ref_04b5fbf2f13de96c951e83dd50986985": ("ispirazione impetuosa", "guerriero", "cavaliere dei draghi purpurei", 10, 130, 128, "manuale_originale_italiano_verificato_visivamente"),
    "ref_06f3d41b096e7afedf928891db26ee7e": ("maestria nell arcano", "chierico", "dominio dell arcano", 17, 128, 126, "original_owner_pdf_visual_verified"),
    "ref_0981ffe0a74b947b42a0b08415ee40ba": ("trasporto irruento", "barbaro", "cammino della furia combattente", 6, 123, 121, "manuale_originale_italiano_verificato_visivamente"),
    "ref_0d74c859e1078d82030e3c55e60d4415": ("incantesimi del dominio dell arcano", "chierico", "dominio dell arcano", 1, 127, 125, "original_owner_pdf_visual_verified"),
    "ref_8778a92d76012285adace3df95457662": ("castigo chiodato", "barbaro", "cammino della furia combattente", 14, 123, 121, "manuale_originale_italiano_verificato_visivamente"),
    "ref_8d926dce8736d5a83cc39449662d5185": ("tocco della morte", "monaco", "via della lunga morte", 3, 136, 134, "original_owner_pdf_visual_verified"),
    "ref_9254d7e221e8d665452c188712b23908": ("incantesimi del giuramento della corona", "paladino", "giuramento della corona", 3, 139, 137, "original_owner_pdf_visual_verified"),
    "ref_93eef50e4929732038367bf8c56c9329": ("ora del mietitore", "monaco", "via della lunga morte", 6, 136, 134, "original_owner_pdf_visual_verified"),
    "ref_7cda37d4b9fd252835c18e5b477d68ef": ("spirito incrollabile", "paladino", "giuramento della corona", 15, 139, 137, "original_owner_pdf_visual_verified"),
    "ref_85f2ee268b9022ba6da1d9c59e38871d": ("spezzaincantesimi", "chierico", "dominio dell arcano", 6, 128, 126, "original_owner_pdf_visual_verified"),
    "ref_cd2bbb63c2130d07a35d34837abe5b64": ("padronanza della morte", "monaco", "via della lunga morte", 11, 137, 135, "original_owner_pdf_visual_verified"),
    "ref_d3e7461a4148f3dde690ed2a60078912": ("incanalare divinita abiurazione arcana", "chierico", "dominio dell arcano", 2, 127, 125, "original_owner_pdf_visual_verified"),
}
_DMG_LAST_FEATURES = {
    "ref_39214d897a2d4f137fb86f83c1a73dd8": ("incantesimi da apostata", "paladino", "paladino apostata", 3),
    "ref_418a2bc9ade4e8265e604d386fe93b86": ("incanalare divinita tocco della morte", "chierico", "dominio della morte", 2),
    "ref_184ed75ab22e37fdd0ddefd584ad930a": ("resistenza soprannaturale", "paladino", "paladino apostata", 15),
    "ref_a9c39fdda054c728e129b96fc2b03b00": ("distruzione inevitabile", "chierico", "dominio della morte", 6),
    "ref_b509e2bd2da1e99387ce88f6410de50b": ("colpo divino morte", "chierico", "dominio della morte", 8),
    "ref_50a7a0edbc1dfffca94f41b6c5035f33": ("aura di odio", "paladino", "paladino apostata", 7),
    "ref_63da063ec358ec0948a3a73386b46ef2": ("signore del terrore", "paladino", "paladino apostata", 20),
    "ref_6485529508c8ce3ebad366bce2ded864": ("incanalare divinita aspetto terrificante", "paladino", "paladino apostata", 3),
    "ref_3910da52d67bebbf39f8df3539d2db3c": ("incanalare divinita controllare non morti", "paladino", "paladino apostata", 3),
    "ref_803c28616897f64af28feec320b84884": ("mietitore migliorato", "chierico", "dominio della morte", 17),
}
_WILDEMOUNT_LAST_SUBCLASSES = {
    "ref_bf57a14d8d628220d1c70d4e1499da16": ("magia della graviturgia", "mago", 186, 187),
    "ref_c3274b30b92ca3756191a4c75bcf35bb": ("cavaliere dell eco", "guerriero", 184, 185),
    "ref_08814f7ecc009f53613f9a443518f60b": ("magia della cronurgia", "mago", 185, 186),
}
_WILDEMOUNT_LAST_FEATURES = {
    "ref_f9691111dffaf537fc0621d63a105642": ("manifestare eco", "guerriero", "cavaliere dell eco", 3, 184),
    "ref_3e2a45200b994669f707622d35c32142": ("avatar dell eco", "guerriero", "cavaliere dell eco", 7, 184),
    "ref_41fa2cff9b9e7d5c8eab97c8a0ebf984": ("incarnazione scatenata", "guerriero", "cavaliere dell eco", 3, 184),
    "ref_99e57e210251e1abff4944576c3ae099": ("consapevolezza temporale", "mago", "magia della cronurgia", 2, 185),
    "ref_a2004de8aef2eb896c85547804352f6a": ("sospensione arcana", "mago", "magia della cronurgia", 10, 185),
    "ref_47e8d53db4fc882f08a2fa5fab47f48e": ("deviazione cronale", "mago", "magia della cronurgia", 2, 185),
    "ref_59dfc94ec67bbf01108ef02257fea295": ("regolare densita", "mago", "magia della graviturgia", 2, 186),
    "ref_bcd6aaa782bc23fc96213004f262373f": ("legione di uno", "guerriero", "cavaliere dell eco", 18, 185),
    "ref_c4569aaa75b8088159fe9be2c80363e0": ("attrazione violenta", "mago", "magia della graviturgia", 10, 186),
    "ref_c6307cb4bd8717064b29f67c2091d568": ("futuro convergente", "mago", "magia della cronurgia", 14, 186),
    "ref_0bbbd8f0a4ffb6a26cf00f817746ba53": ("pozzo gravitazionale", "mago", "magia della graviturgia", 6, 186),
    "ref_3578ccd45368739b4190951516ab8fd6": ("martire d ombra", "guerriero", "cavaliere dell eco", 10, 184),
    "ref_8c2e398ce3536e29d2b6f0c24681ea41": ("recuperare potenziale", "guerriero", "cavaliere dell eco", 15, 185),
    "ref_906f081fb211e078d49c5462811ee650": ("stasi momentanea", "mago", "magia della cronurgia", 6, 185),
    "ref_76b5e4aa0b9a748fbdf753a43a54db36": ("orizzonte degli eventi", "mago", "magia della graviturgia", 14, 186),
}


def _last_supplement_source(row, edition):
    if edition != "2014" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    rid = row.get("id")
    name = normalize_reference_name(str(row.get("name", "")))
    parent = normalize_reference_name(str(row.get("parent_class", "")))
    sub = normalize_reference_name(str(row.get("parent_subclass") or ""))
    level = str(row.get("level") or (row.get("attributes") or {}).get("livello"))
    refs = [r for r in row.get("source_refs") or [] if isinstance(r, dict) and r.get("source_status") in (None, "active") and r.get("ruleset") in (None, "2014")]
    kind = row.get("reference_type")
    if rid in _SCAG_LAST_SUBCLASSES and kind == "subclass":
        expected_name, expected_parent, physical, end, page = _SCAG_LAST_SUBCLASSES[rid]
        if (name, parent) != (expected_name, expected_parent):
            return None
        role, scope = "owner_original_scan_visual_source_2014", "headings_only"
        title, filename, sha = "Guida degli Avventurieri alla Costa della Spada", "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf", "a0fabb873bc91ad528f542400c4764b03d82ffa3f3b497491b240570d3ef2dc2"
    elif rid in _SCAG_LAST_FEATURES and kind == "class_feature":
        n, p, s, l, physical, page, role = _SCAG_LAST_FEATURES[rid]
        if (name, parent, sub, level) != (n, p, s, str(l)):
            return None
        end, scope = physical, "heading_only"
        title, filename, sha = "Guida degli Avventurieri alla Costa della Spada", "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf", "a0fabb873bc91ad528f542400c4764b03d82ffa3f3b497491b240570d3ef2dc2"
    elif rid == "ref_9e247ce16bdc14225dbad624f24ad021" and kind == "subclass" and (name, parent) == ("paladino apostata", "paladino"):
        physical = end = page = 97
        role, scope = "owner_dm_guide_2014_original_scanned", None
        title, filename, sha = "Guida del Dungeon Master", "724962906-D-D-5e-Manuale-Del-Dungeon-Master.pdf", "d22dc45050343159e447ce8bfc02035d536094ee3f29e12593bc76471e369719"
    elif rid in _DMG_LAST_FEATURES and kind == "class_feature":
        n, p, s, l = _DMG_LAST_FEATURES[rid]
        if (name, parent, sub, level) != (n, p, s, str(l)):
            return None
        physical = end = page = 97
        role, scope = "owner_original_Italian_pdf_image_review", "heading_only"
        title, filename, sha = "Guida del Dungeon Master", "724962906-D-D-5e-Manuale-Del-Dungeon-Master.pdf", "d22dc45050343159e447ce8bfc02035d536094ee3f29e12593bc76471e369719"
    elif rid in _WILDEMOUNT_LAST_SUBCLASSES and kind == "subclass":
        n, p, physical, end = _WILDEMOUNT_LAST_SUBCLASSES[rid]
        if (name, parent) != (n, p):
            return None
        page, role, scope = physical - 1, "primary_private_original_full_subclass_section", None
        title, filename, sha = "Explorer's Guide to Wildemount", "469650052-Explorer-s-Guide-to-Wildemount-pdf.pdf", "15b34ddd1b33832fe2169821974d3a8d2de8470679ec49225e7e8669f029ce76"
    elif rid in _WILDEMOUNT_LAST_FEATURES and kind == "class_feature":
        n, p, s, l, physical = _WILDEMOUNT_LAST_FEATURES[rid]
        if (name, parent, sub, level) != (n, p, s, str(l)):
            return None
        page, end, role, scope = physical - 1, physical, "original_owner_english_pdf_text_verified", "heading_only"
        title, filename, sha = "Explorer's Guide to Wildemount", "469650052-Explorer-s-Guide-to-Wildemount-pdf.pdf", None
    else:
        return None
    if any(r.get("filename") == filename and r.get("source_role") == role and (sha is None and r.get("sha256") in (None, "15b34ddd1b33832fe2169821974d3a8d2de8470679ec49225e7e8669f029ce76") or sha is not None and r.get("sha256") == sha) and r.get("physical_page_start") == physical and r.get("physical_page_end") == end and (scope is None or r.get("source_text_scope") == scope) for r in refs):
        return {"title": title, "page": page, "physicalPage": physical, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Exact, previously verified owner Tasha spell records referenced by the
# class-list pages. Only source metadata is restored: the actual spell data
# stays in the owner's library, and no new spell row is created.
_TASHA_OPTIONAL_SOURCE_SHA = "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
_REVIEWED_TASHA_OPTIONAL_SPELLS = {
    'ref_1115bf14b456cfd3824fba31dda5fb78': ('Scheggia della Mente', 0, 115, 115, 'original_pdf_full_spell_checked'),
    'ref_139c2ced1e66a947692d107b3cb0213c': ("Evoca Bestia d'Ombra", 3, 108, 109, 'original_pdf_full_spell_visual_verified'),
    'ref_24667e8ddec511bd101c79d19517307c': ('Evoca Aberrazione', 4, 107, 108, 'original_pdf_full_spell_visual_verified'),
    'ref_2dab55d03f261bbb088f562f60d8a372': ('Evoca Immondo', 6, 111, 112, 'original_pdf_full_spell_visual_verified'),
    'ref_4a9c2c35c5145be9a13076e3d45c5eb5': ('Sudario Spirituale', 3, 117, 117, 'original_pdf_full_description_4_spells_checked'),
    'ref_511ef4d0fbcbce30286f10dc43fc3625': ('Lama Rombante', 0, 114, 114, 'original_pdf_full_spell_checked'),
    'ref_59c33ad917055bdc8bf88e0fb094bb09': ('Sogno Del Velo Celeste', 7, 116, 116, 'original_pdf_full_description_4_spells_checked'),
    'ref_5a28b88ad9b59529349ea95940fa7d72': ('Evoca Non Morto', 3, 112, 113, 'original_pdf_full_spell_visual_verified'),
    'ref_637ea83cb706719a6d851acf85b3157f': ('Lama del Disastro', 9, 113, 114, 'original_pdf_full_spell_visual_verified'),
    'ref_7451d0a0f981a96e211c28b659343552': ('Evoca Folletto', 3, 111, 111, 'original_pdf_full_spell_visual_verified'),
    'ref_91cfb51360431690aff57211d5280aba': ('Evoca Celestiale', 5, 109, 110, 'original_pdf_full_spell_visual_verified'),
    'ref_8a6a2f940c28528ab266b05046269b1c': ('Turbine Di Spade', 0, 117, 117, 'original_pdf_full_description_4_spells_checked'),
    'ref_94d7b104f762bfbc07c6763a06ffc4f0': ('Evoca Costrutto', 4, 110, 110, 'original_pdf_full_spell_visual_verified'),
    'ref_ab0d7ed8249f51ddb61d9f4c29c925b2': ('Scudiscio Mentale Di Tasha', 2, 116, 116, 'original_pdf_full_description_4_spells_checked'),
    'ref_bccf5c477b840ad6b179f9555d1889d9': ('Lama Verdefiamma', 0, 114, 114, 'original_pdf_full_spell_checked'),
    'ref_be85aad18dc21281cf97c9665aec3f2f': ('Evocare Bestia', 2, 113, 113, 'original_pdf_full_spell_visual_verified'),
    'ref_dd5ffc94bba0250ba95e0c41af46e12d': ('Abito Ultratterreno di Tasha', 6, 107, 107, 'original_pdf_full_spell_visual_verified'),
    'ref_ddb5c7f4fcaa3d8b8811e366198211f2': ('Miscela Caustica di Tasha', 1, 115, 115, 'original_pdf_full_spell_checked'),
    'ref_e090f850f3b596064ac05c8ebf925a60': ('Fortezza della Mente', 3, 113, 113, 'original_pdf_full_spell_visual_verified'),
    'ref_e6f520cf10dbd584bc8f5315698c16b6': ('Lenza Elettrizzante', 0, 115, 115, 'original_pdf_full_spell_checked'),
    'ref_f7861dccd3b3f41f4fccf2d9dc62e12f': ('Evoca Elementale', 4, 110, 111, 'original_pdf_full_spell_visual_verified'),
}


def _reviewed_tasha_optional_spell_source(record, edition):
    entry = _REVIEWED_TASHA_OPTIONAL_SPELLS.get(record.get("id"))
    if edition != "2014" or not entry or record.get("reference_type") != "spell" or record.get("review_status") != "verified" or not reference_is_trusted(record):
        return None
    name, level, first, last, role = entry
    attrs = record.get("attributes") or {}
    if normalize_reference_name(str(record.get("name") or "")) != normalize_reference_name(name) or str(attrs.get("livello")) != str(level):
        return None
    if not any(isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it"
               and ref.get("physical_sha256") == _TASHA_OPTIONAL_SOURCE_SHA
               and ref.get("physical_page_start") == first and ref.get("physical_page_end") == last
               and ref.get("source_role") == role for ref in record.get("source_refs") or []):
        return None
    return {"title": "Calderone Omnicomprensivo di Tasha", "page": first, "physicalPage": first,
            "edition": "2014", "verification": "owner_spell_visual_20261231"}


# Only the two independently reviewed in-game options from the owner's
# 2014 DMG table are eligible; no inferred real-world weapon properties.
_GAME_FIREARM_IDS = {
    "ref_cac53bbb725958fc9058bae01f9b36c6": "pistola",
    "ref_ed16b486cce75fcfbc531c872cab97ad": "moschetto",
}


def _reviewed_game_firearm_source(record, edition):
    if (edition != "2014" or record.get("reference_type") != "weapon"
            or record.get("review_status") != "verified" or not reference_is_trusted(record)
            or _GAME_FIREARM_IDS.get(record.get("id")) != normalize_reference_name(str(record.get("name", "")))):
        return None
    if any(isinstance(ref, dict) and ref.get("logical_source_id") == "dmg_2014_it"
           and ref.get("source_role") == "owner_original_pdf_visual_verified"
           and ref.get("physical_sha256") == "d22dc45050343159e447ce8bfc02035d536094ee3f29e12593bc76471e369719"
           and ref.get("physical_page_start") == ref.get("physical_page_end") == 268
           and ref.get("source_status") in (None, "active")
           and ref.get("ruleset") in (None, "2014") and ref.get("edition") in (None, "2014")
           for ref in record.get("source_refs") or []):
        return {"title": "Manuale del Dungeon Master", "page": 268, "edition": "2014"}
    return None


def _source(record, edition):
    if record.get("review_status") != "verified" or not reference_is_trusted(record):
        return None
    if tattoo := _reviewed_tasha_common_tattoo_source(record, edition):
        return tattoo
    if game_firearm := _reviewed_game_firearm_source(record, edition):
        return game_firearm
    if reviewed_undead_table := _undead_undying_table_source(record, edition):
        return reviewed_undead_table
    if reviewed_patron_table := _reviewed_tasha_patron_table_source(record, edition):
        return reviewed_patron_table
    if reviewed_optional_spell := _reviewed_tasha_optional_spell_source(record, edition):
        return reviewed_optional_spell
    if variant_source := _scag_variant_source(record, edition):
        return variant_source
    attrs = record.get("attributes") or {}
    for ref in record.get("source_refs") or []:
        if not isinstance(ref, dict):
            continue
        direct = ref.get("ruleset") == edition and ref.get("source_status") == "active"
        weapon_table = (
            record.get("reference_type") == "weapon" and edition == "2014"
            and ref.get("edition") == edition
            and ref.get("source_role") == "owner_original_pdf_visual_checked"
            and ref.get("logical_source_id") == "phb_2014_it"
            and attrs.get("phb_2014_full_equipment_table_independent_qa_20261028", {}).get("weapon_cost_damage_type_checked") is True
        )
        artificer = (
            edition == "2014" and record.get("reference_type") == "class"
            and normalize_reference_name(record.get("name", "")) == "artefice"
            and ref.get("source_role") == "owner_library_visual_primary_class_rules"
            and isinstance(ref.get("physical_page_start"), int)
        )
        stars = (
            edition == "2014" and record.get("reference_type") == "subclass"
            and normalize_reference_name(record.get("name", "")) == "circolo delle stelle"
            and ref.get("language") == "it" and "TASHA" in str(ref.get("filename", "")).upper()
            and isinstance(ref.get("page"), int)
        )
        infusion = edition == "2014" and (_infusion_record(record) or _replica_table(record)) and (
            ref.get("logical_source_id") == "tce_2020_it" and ref.get("source_role") in ("owner_original_pdf_visual_verified", "owner_original_full_page_visual_verified", "original_pdf_visual_verified")
            or _infusion_record(record) and isinstance(ref.get("page"), int) and bool(attrs.get("verifica_20261025"))
        )
        mundane = edition == "2014" and record.get("reference_type") in ("armor", "shield") and ref.get("edition") == edition and ref.get("logical_source_id") == "phb_2014_it" and ref.get("source_role") == "owner_original_pdf_visual_checked"
        # These are original 2014-system Tasha records with explicitly
        # reviewed source identity. A subclass heading identifies the option;
        # it does not certify the implementation of each feature.
        tasha = (
            edition == "2014" and record.get("reference_type") in ("subclass", "class_feature", "feat")
            and ref.get("logical_source_id") == "tce_2020_it"
            and ref.get("source_role") in ("original_pdf_full_page_visual_verified", "original_pdf_visual_editorial_summary", "original_pdf_visual_editorial_feat", "owner_original_pdf_visual_verified", "owner_original_full_page_visual_verified", "original_pdf_visual_verified")
            and isinstance(ref.get("page") or ref.get("physical_page_start") or attrs.get("pagina_originale"), int)
        )
        tasha_sub = (
            edition == "2014" and record.get("reference_type") == "subclass"
            and "TASHA" in str(ref.get("filename", "")).upper()
            and isinstance(ref.get("physical_page_start"), int)
            and ref.get("source_role") in ("owner_original_scan_manual_visual_mechanics_verified", "primary_owner_original_pdf_visual_verified", "owner_library_primary_visual_source", "owner_primary_Tasha_visual_review", "private_pdf_visual_primary", "private_original_scanned_visual")
        )
        tool_table = (
            edition == "2014" and record.get("reference_type") == "tool"
            and ref.get("logical_source_id") == "phb_2014_it"
            and ref.get("source_role") == "owner_original_pdf_visual_verified"
            and ref.get("physical_page_start") == 154
            and attrs.get("phb_2014_riga_originale_p154_verificata") is True
        )
        if direct or tool_table or weapon_table or artificer or stars or infusion or mundane or tasha or tasha_sub:
            return {"title": ref.get("source_title") or ("Calderone Omnicomprensivo di Tasha" if artificer or stars or infusion or tasha or tasha_sub else "Manuale del Giocatore"),
                    "page": ref.get("page") or ref.get("page_start") or ref.get("physical_page_start") or attrs.get("pagina_originale") or next((r.get("page") for r in record.get("source_refs") or [] if isinstance(r, dict) and isinstance(r.get("page"), int)), None), "edition": edition}
    for ref in record.get("source_refs") or []:
        if isinstance(ref, dict) and (legacy := _legacy_2014_source(record, ref, edition)):
            return legacy
    return (_last_supplement_source(record, edition) or _reviewed_svirfneblin_feat_source(record, edition) or _reviewed_scribes_subclass_source(record, edition) or _reviewed_spirits_source(record, edition) or _reviewed_lunar_source(record, edition) or _reviewed_tasha_paladin_source(record, edition) or _reviewed_mercy_dragon_source(record, edition) or _reviewed_monk_source(record, edition) or _reviewed_drake_source(record, edition) or _reviewed_ranger_source(record, edition) or _reviewed_druid_circle_table_source(record, edition) or _reviewed_sorcerer_table_source(record, edition) or _reviewed_tasha_origin_spell_source(record, edition)
            or _patron_heading_identity_source(record, edition))


def _progression(attrs):
    for key in ("riepilogo_progressione_per_livello", "riepilogo_privilegi_per_livello",
                "progressione_per_livello", "privilegi_per_livello", "progressione_privilegi", "progressione"):
        data = attrs.get(key)
        if isinstance(data, dict):
            result = []
            for level, value in data.items():
                if not str(level).isdigit() or not 1 <= int(level) <= 20:
                    continue
                label = "; ".join(v for v in value if isinstance(v, str)) if isinstance(value, list) else value
                if isinstance(label, str) and label.strip() and len(label) <= 400:
                    result.append({"level": int(level), "label": label})
            if result:
                return sorted(result, key=lambda row: row["level"])
        if isinstance(data, list):
            result = []
            for value in data:
                m = re.fullmatch(r"(\d{1,2})\s*[:°-]\s*(.{1,400})", value) if isinstance(value, str) else None
                if m and 1 <= int(m[1]) <= 20:
                    result.append({"level": int(m[1]), "label": m[2]})
            if result:
                return sorted(result, key=lambda row: row["level"])
    return []


# Compact factual tables checked against individual owner-verified 2014-system
# feature records. These are access rules, not descriptions or card contents.
REVIEWED_SPELL_TABLES = {
    "incantesimi del dominio dell arcano": ("chierico", "dominio dell arcano", False, {1: ["Dardo Incantato","Individuazione del Magico"], 3: ["Arma Magica","Aura Magica di Nystul"], 5: ["Cerchio Magico","Dissolvi Magie"], 7: ["Occhio Arcano","Scrigno Segreto di Leomund"], 9: ["Cerchio di Teletrasporto","Legame Planare"]}),
    "incantesimi del giuramento della corona": ("paladino", "giuramento della corona", False, {3: ["Comando","Duello Obbligato"], 5: ["Vincolo di Interdizione","Zona di Verità"], 9: ["Aura di Vitalità","Guardiani Spirituali"], 13: ["Esilio","Guardiano della Fede"], 17: ["Cerchio di Potere","Costrizione"]}),
    "incantesimi da apostata": ("paladino", "paladino apostata", False, {3: ["Infliggi Ferite","Intimorire Infernale"], 5: ["Corona di Follia","Oscurità"], 9: ["Animare Morti","Scagliare Maledizione"], 13: ["Confusione","Inaridire"], 17: ["Contagio","Dominare Persone"]}),
    "incantesimi del dominio dell inganno": ("chierico", "dominio dell inganno", False, {1: ["Camuffare Se Stesso","Charme su Persone"], 3: ["Immagine Speculare","Passare Senza Tracce"], 5: ["Dissolvi Magie","Intermittenza"], 7: ["Metamorfosi","Porta Dimensionale"], 9: ["Dominare Persone","Modificare Memoria"]}),
    "incantesimi del dominio della forgia": ("chierico", "dominio della forgia", False, {1: ["Identificare","Punizione Incandescente"], 3: ["Arma Magica","Riscaldare il Metallo"], 5: ["Arma Elementale","Protezione dall'Energia"], 7: ["Fabbricare","Muro di Fuoco"], 9: ["Animare Oggetti","Creazione"]}),
    "incantesimi del dominio della morte": ("chierico", "dominio della morte", False, {1: ["Raggio di Infermità","Vita Falsata"], 3: ["Cecità/Sordità","Raggio di Affaticamento"], 5: ["Animare Morti","Tocco del Vampiro"], 7: ["Inaridire","Interdizione alla Morte"], 9: ["Guscio Anti-Vita","Nube Mortale"]}),
    "incantesimi del dominio della natura": ("chierico", "dominio della natura", False, {1: ["Amicizia con gli Animali","Parlare con gli Animali"], 3: ["Crescita di Spine","Pelle Coriacea"], 5: ["Crescita Vegetale","Muro di Vento"], 7: ["Dominare Bestie","Rampicante Afferrante"], 9: ["Piaga degli Insetti","Traslazione Arborea"]}),
    "incantesimi del dominio della tomba": ("chierico", "dominio della tomba", False, {1: ["Anatema","Vita Falsata"], 3: ["Raggio di Affaticamento","Riposo Inviolato"], 5: ["Rinascita","Tocco del Vampiro"], 7: ["Inaridire","Interdizione alla Morte"], 9: ["Guscio Anti-Vita","Rianimare Morti"]}),
    "incantesimi del dominio della vita": ("chierico", "dominio della vita", False, {1: ["Benedizione","Cura Ferite"], 3: ["Arma Spirituale","Ristorare Inferiore"], 5: ["Faro di Speranza","Rinascita"], 7: ["Guardiano della Fede","Interdizione alla Morte"], 9: ["Cura Ferite di Massa","Rianimare Morti"]}),
    "incantesimi del giuramento degli antichi": ("paladino", "giuramento degli antichi", False, {3: ["Colpo Intrappolante","Parlare con gli Animali"], 5: ["Bagliore Lunare","Passo Velato"], 9: ["Crescita Vegetale","Protezione dall'Energia"], 13: ["Pelle di Pietra","Tempesta di Ghiaccio"], 17: ["Comunione con la Natura","Traslazione Arborea"]}),
    "incantesimi del giuramento di dedizione": ("paladino", "giuramento di dedizione", False, {3: ["Protezione dal Bene e dal Male","Santuario"], 5: ["Ristorare Inferiore","Zona di Verità"], 9: ["Dissolvi Magie","Faro di Speranza"], 13: ["Guardiano della Fede","Libertà di Movimento"], 17: ["Colpo Infuocato","Comunione"]}),
    "incantesimi del giuramento di redenzione": ("paladino", "giuramento di redenzione", False, {3: ["Santuario","Sonno"], 5: ["Blocca Persone","Calmare Emozioni"], 9: ["Controincantesimo","Trama Ipnotica"], 13: ["Sfera Elastica di Otiluke","Pelle di Pietra"], 17: ["Blocca Mostri","Muro di Forza"]}),
    "incantesimi del giuramento di vendetta": ("paladino", "giuramento di vendetta", False, {3: ["Anatema","Marchio del Cacciatore"], 5: ["Blocca Persone","Passo Velato"], 9: ["Protezione dall'Energia","Velocità"], 13: ["Esilio","Porta Dimensionale"], 17: ["Blocca Mostri","Scrutare"]}),
    "incantesimi dell alchimista": ("artefice", "alchimista", False, {3: ["Parola Guaritrice","Raggio di Infermità"], 5: ["Freccia Acida di Melf","Sfera Infuocata"], 9: ["Forma Gassosa","Parola Guaritrice di Massa"], 13: ["Inaridire","Interdizione alla Morte"], 17: ["Nube Mortale","Rianimare Morti"]}),
    "incantesimi dell artigliere": ("artefice", "artigliere", False, {3: ["Onda Tonante","Scudo"], 5: ["Frantumare","Raggio Rovente"], 9: ["Muro di Vento","Palla di Fuoco"], 13: ["Muro di Fuoco","Tempesta di Ghiaccio"], 17: ["Cono di Freddo","Muro di Forza"]}),
    "lista ampliata degli incantesimi dell immondo": ("warlock", "l immondo", True, {1: ["Comando","Mani Brucianti"], 2: ["Cecità/Sordità","Raggio Rovente"], 3: ["Nube Maleodorante","Palla di Fuoco"], 4: ["Muro di Fuoco","Scudo di Fuoco"], 5: ["Colpo Infuocato","Santificare"]}),
    "incantesimi del fabbro da battaglia": ("artefice", "fabbro da battaglia", False, {3: ["Eroismo","Scudo"], 5: ["Punizione Marchiante","Vincolo di Interdizione"], 9: ["Aura di Vitalità","Evoca Raffica"], 13: ["Aura di Purezza","Scudo di Fuoco"], 17: ["Cura Ferite di Massa","Punizione Esiliante"]}),
    "incantesimi del dominio della guerra": ("chierico", "dominio della guerra", False, {1: ["Favore Divino","Scudo della Fede"], 3: ["Arma Magica","Arma Spirituale"], 5: ["Guardiani Spirituali","Manto del Crociato"], 7: ["Libertà di Movimento","Pelle di Pietra"], 9: ["Blocca Mostri","Colpo Infuocato"]}),
    "incantesimi del dominio della luce": ("chierico", "dominio della luce", False, {1: ["Luminescenza","Mani Brucianti"], 3: ["Raggio Rovente","Sfera Infuocata"], 5: ["Luce Diurna","Palla di Fuoco"], 7: ["Guardiano della Fede","Muro di Fuoco"], 9: ["Colpo Infuocato","Scrutare"]}),
    "incantesimi del giuramento di conquista": ("paladino", "giuramento di conquista", False, {3: ["Armatura di Agathys","Comando"], 5: ["Arma Spirituale","Blocca Persone"], 9: ["Paura","Scagliare Maledizione"], 13: ["Dominare Bestie","Pelle di Pietra"], 17: ["Nube Mortale","Dominare Persone"]}),
    "lista ampliata degli incantesimi del celestiale": ("warlock", "il celestiale", True, {1: ["Cura Ferite","Dardo Tracciante"], 2: ["Ristorare Inferiore","Sfera Infuocata"], 3: ["Luce Diurna","Rinascita"], 4: ["Guardiano della Fede","Muro di Fuoco"], 5: ["Colpo Infuocato","Ristorare Superiore"]}),
    "lista ampliata degli incantesimi della lama del sortilegio": ("warlock", "lama del sortilegio", True, {1: ["Punizione Collerica","Scudo"], 2: ["Punizione Marchiante","Sfocatura"], 3: ["Arma Elementale","Intermittenza"], 4: ["Allucinazione Mortale","Punizione Demoralizzante"], 5: ["Cono di Freddo","Punizione Esiliante"]}),
}


# Three Tasha domain tables independently read from the owner copy, printed
# pp.31,33,34. Domain spells are always prepared at the respective cleric level.
_TASHA_CLERIC_DOMAIN_TABLES = {
    "ref_1d2551a566d9545b946fe6497bf5227e": ("dominio del crepuscolo", {1: ["Luminescenza", "Sonno"], 3: ["Bagliore Lunare", "Vedere Invisibilità"], 5: ["Aura di Vitalità", "Capanna di Leomund"], 7: ["Aura di Vita", "Invisibilità Superiore"], 9: ["Cerchio di Potere", "Fuorviare"]}),
    "ref_aebdee9e026f5b2cab5f01fa4903abcc": ("dominio dell ordine", {1: ["Comando", "Eroismo"], 3: ["Blocca Persone", "Zona di Verità"], 5: ["Lentezza", "Parola Guaritrice di Massa"], 7: ["Compulsione", "Localizza Creatura"], 9: ["Comunione", "Dominare Persone"]}),
    "ref_c52cab1a9cdf5d7bae9ed70e768d5f16": ("dominio della pace", {1: ["Eroismo", "Santuario"], 3: ["Aiuto", "Vincolo di Interdizione"], 5: ["Faro di Speranza", "Inviare"], 7: ["Aura di Purezza", "Sfera Elastica di Otiluke"], 9: ["Legame Telepatico di Rary", "Ristorare Superiore"]}),
}


# Read from the owner Italian Tasha source, physical pages 16, 78 and 79.
# The immutable IDs, headings and physical page metadata are matched before
# projecting these tables; the spell records themselves remain in the library.
_TASHA_PATRON_TABLES = {
    "ref_cff64df99ba433e4b7e52fc730e79f78": ("lista ampliata degli incantesimi del genio", "warlock", "il genio", 1, 77, 78),
    "ref_c0aa68f6382bb1131ec39000fd88600e": ("incantesimi aggiuntivi dell insondabile", "warlock", "l insondabile", 1, 79, 79),
    "ref_2d56b69c9dbc4b9e5ee325633eadeab8": ("incantesimi dell armaiolo", "artefice", "armaiolo", 3, 16, 16),
}
_TASHA_ARMORER_SPELLS = [
    ["Dardo Incantato", "Onda Tonante"], ["Frantumare", "Immagine Speculare"],
    ["Fulmine", "Trama Ipnotica"], ["Invisibilità Superiore", "Scudo di Fuoco"], ["Muro di Forza", "Passapareti"],
]
_TASHA_FATHOMLESS_SPELLS = [
    ["Creare o Distruggere Acqua", "Onda Tonante"], ["Folata di Vento", "Silenzio"],
    ["Fulmine", "Tempesta di Nevischio"], ["Controllare Acqua", "Evoca Elementale"], ["Cono di Freddo", "Mano di Bigby"],
]
_TASHA_GENIE_SPELLS = {
    None: ["Individuazione del Bene e del Male", "Allucinazione di Forza", "Creare Cibo e Acqua", "Allucinazione Mortale", "Creazione"],
    "dao": ["Santuario", "Crescita di Spine", "Fondersi nella Pietra", "Scolpire Pietra", "Muro di Pietra"],
    "djinni": ["Onda Tonante", "Folata di Vento", "Muro di Vento", "Invisibilità Superiore", "Sembrare"],
    "efreeti": ["Mani Brucianti", "Raggio Rovente", "Palla di Fuoco", "Scudo di Fuoco", "Colpo Infuocato"],
    "marid": ["Nube di Nebbia", "Sfocatura", "Tempesta di Nevischio", "Controllare Acqua", "Cono di Freddo"],
}


def _reviewed_tasha_patron_table_source(row, edition):
    entry = _TASHA_PATRON_TABLES.get(row.get("id"))
    if edition != "2014" or not entry or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    n, p, sub, level, physical, table_page = entry
    if (normalize_reference_name(str(row.get("name") or "")), normalize_reference_name(str(row.get("parent_class") or "")), normalize_reference_name(str(row.get("parent_subclass") or "")), str(row.get("level"))) != (n, p, sub, str(level)):
        return None
    refs = [ref for ref in row.get("source_refs") or [] if isinstance(ref, dict)]
    if any(ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014") or ref.get("edition") not in (None, "2014") for ref in refs):
        return None
    if not any(ref.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf" and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == physical and ref.get("physical_page_end") == physical and ref.get("sha256") in (None, _TASHA_OPTIONAL_SOURCE_SHA) and (p != "artefice" or ref.get("sha256") == _TASHA_OPTIONAL_SOURCE_SHA and ref.get("source_role") == "original_Italian_owner_pdf_verified") for ref in refs):
        return None
    return {"title": "Calderone Omnicomprensivo di Tasha", "page": table_page - 1, "physicalPage": table_page, "edition": "2014", "verification": "owner_table_visual_20261231"}


# Independently checked the original owner scans: Van Richten physical
# page 30, and Sword Coast physical spread 144 (printed page 142).
_UNDEAD_UNDYING_TABLES = {
    "ref_05c6cd07738f055f4c015ef1c8a05b70": (
        "incantesimi aggiuntivi del non morto", "il non morto", "Guida di Van Richten a Ravenloft", "667440680-Guida-Di-Von-Richten-a-Ravenloft.pdf", "7d8e6479f592df1630fc3abb02d3612a1d8514b3faff8d558288005185980209", 30, 30, "original_owner_pdf_visual_check", [
            ["Anatema", "Vita Falsata"], ["Allucinazione di Forza", "Cecità/Sordità"], ["Destriero Fantomatico", "Parlare con i Morti"], ["Interdizione alla Morte", "Invisibilità Superiore"], ["Guscio Anti-Vita", "Nube Mortale"],
        ]),
    "ref_8425b50ae5fde140ccd37926f7c23e3f": (
        "lista ampliata degli incantesimi (imperituro)", "l imperituro", "Guida degli Avventurieri alla Costa della Spada", "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf", "a0fabb873bc91ad528f542400c4764b03d82ffa3f3b497491b240570d3ef2dc2", 144, 142, "original_owner_pdf_visual_verified", [
            ["Raggio di Infermità", "Vita Falsata"], ["Cecità/Sordità", "Silenzio"], ["Morte Apparente", "Parlare con i Morti"], ["Aura di Vita", "Interdizione alla Morte"], ["Conoscenza delle Leggende", "Contagio"],
        ]),
}


def _undead_undying_table_source(row, edition):
    entry = _UNDEAD_UNDYING_TABLES.get(row.get("id"))
    if edition != "2014" or not entry or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    n, sub, title, filename, sha, physical, printed, role, _ = entry
    if (normalize_reference_name(str(row.get("name") or "")), normalize_reference_name(str(row.get("parent_class") or "")), normalize_reference_name(str(row.get("parent_subclass") or "")), str(row.get("level"))) != (normalize_reference_name(n), "warlock", sub, "1"):
        return None
    refs = [r for r in row.get("source_refs") or [] if isinstance(r, dict)]
    if any(r.get("source_status") not in (None, "active") or r.get("ruleset") not in (None, "2014") or r.get("edition") not in (None, "2014") for r in refs):
        return None
    if not any(r.get("filename") == filename and r.get("source_role") == role and r.get("source_text_scope") == "heading_only" and r.get("physical_page_start") == physical and r.get("physical_page_end") == physical and r.get("sha256") in (None, sha) and (sub != "l imperituro" or r.get("sha256") == sha) and (sub != "il non morto" or r.get("logical_source_id") == "vrgr_2021_it") for r in refs):
        return None
    return {"title": title, "page": printed, "physicalPage": physical, "edition": "2014", "verification": "owner_table_visual_20261231"}


def _spell_access(row, source):
    if source["edition"] != "2014" or source.get("verification") == "heading_only" or row.get("reference_type") not in ("subclass", "class_feature"):
        return []
    attrs = row.get("attributes") or {}
    parent = row.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe")
    sub = row.get("name") if row.get("reference_type") == "subclass" else row.get("parent_subclass") or attrs.get("sottoclasse_genitore") or attrs.get("sottoclasse")
    if not isinstance(parent, str) or not isinstance(sub, str):
        return []
    p = normalize_reference_name(parent)
    s = normalize_reference_name(sub)
    tiers = []

    def add(table, kind, expected_levels, spell_level, terrain=None, expanded=False, reviewed=False):
        if not isinstance(table, dict):
            return
        for key, names in table.items():
            if not str(key).isdigit() or int(key) not in expected_levels or not isinstance(names, list) or len(names) != 2:
                continue
            if not all(isinstance(n, str) and 1 <= len(n.strip()) <= 100 for n in names):
                continue
            level = int(key)
            for name in names:
                spell_name = name.strip()
                # Exact imported PHB Great Old One table alias; the actual
                # PHB spell record is Allucinazione di Forza (Phantasmal Force).
                # https://www.dndbeyond.com/posts/454-spell-spotlight-phantasmal-force-phantasmal-killer
                if (
                    row.get("id") == "ref_403911b5e4a37fb61f9b15aae74f3c3e"
                    and p == "warlock" and s == "il grande antico" and kind == "expanded" and level == 2
                    and source.get("title") == "Manuale del Giocatore" and source.get("page") == 117
                    and normalize_reference_name(spell_name) == "forza fantasmagorica"
                ):
                    spell_name = "Allucinazione di Forza"
                tiers.append({"id": row["id"], "name": spell_name, "parent": parent,
                    "subclass": sub, "classLevel": 2 * level - 1 if expanded else level,
                    "spellLevel": spell_level(level), "mode": kind, "source": source, "tableKind": "reviewedFeature" if reviewed else "structured",
                    **({"terrain": terrain} if terrain else {})})

    if p == "chierico":
        add(attrs.get("incantesimi_dominio_per_livello"), "prepared", (1, 3, 5, 7, 9), lambda n: (n + 1) // 2)
        table = _TASHA_CLERIC_DOMAIN_TABLES.get(row.get("id"))
        if table and s == table[0] and _tasha_reviewed_class_source(row, "2014"):
            add(table[1], "prepared", (1, 3, 5, 7, 9), lambda n: (n + 1) // 2, reviewed=True)
    if p == "paladino":
        add(attrs.get("incantesimi_giuramento_per_livello"), "prepared", (3, 5, 9, 13, 17), lambda n: (n + 3) // 4)
    if p == "warlock":
        add(attrs.get("incantesimi_ampliati_per_livello"), "expanded", (1, 2, 3, 4, 5), lambda n: n, expanded=True)
    if p == "druido" and s == "circolo della terra":
        terrains = attrs.get("incantesimi_circolo_per_terreno")
        if isinstance(terrains, dict):
            for terrain, table in terrains.items():
                if normalize_reference_name(terrain) in {"artico", "costa", "deserto", "foresta", "montagna", "palude", "prateria", "underdark"}:
                    add(table, "prepared", (3, 5, 7, 9), lambda n: (n + 1) // 2, terrain=terrain)
    # Verified subclass grants are distinct from the ordinary selection.
    name_key = normalize_reference_name(row.get("name", ""))
    def grant(name, level, class_level, **extra):
        tiers.append({"id": row["id"], "name": name, "parent": parent,
                      "subclass": sub, "classLevel": class_level, "spellLevel": level,
                      "mode": "prepared", "source": source, "tableKind": "reviewedFeature", **extra})
    # Knowledge domain lacks a separate feature card. Its exact original
    # Italian subclass row cites the verified table page in the owner scan.
    if row.get("id") == "ref_a42517131288c8edbb4becdb5598d483" and row.get("reference_type") == "subclass" and (p, s) == ("chierico", "dominio della conoscenza") and source.get("page") == 59 and any(isinstance(ref, dict) and ref.get("filename") == "Manuale del Giocatore (1).pdf" and ref.get("page") == 59 and ref.get("role") == "visual_catalog" and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in row.get("source_refs") or []):
        add({1: ["Comando", "Identificare"], 3: ["Presagio", "Suggestione"], 5: ["Anti-Individuazione", "Parlare con i Morti"], 7: ["Confusione", "Occhio Arcano"], 9: ["Conoscenza delle Leggende", "Scrutare"]}, "prepared", (1, 3, 5, 7, 9), lambda n: (n + 1) // 2, reviewed=True)
    # These two original Italian PHB tables were missing from the imported
    # structured tables. Source is the exact owner-gated class-feature row.
    if row.get("id") == "ref_1bcc2c540f5d175c3d59acf47e0763db" and (p, s) == ("chierico", "dominio della tempesta") and source.get("verification") == "owner_rule_visual_20261231" and source.get("physicalPage") == 63 and _phb_reviewed_cleric_source(row, "2014", True):
        add({1: ["Nube di Nebbia", "Onda Tonante"], 3: ["Folata di Vento", "Frantumare"], 5: ["Invocare il Fulmine", "Tempesta di Nevischio"], 7: ["Controllare Acqua", "Tempesta di Ghiaccio"], 9: ["Onda Distruttiva", "Piaga degli Insetti"]}, "prepared", (1, 3, 5, 7, 9), lambda n: (n + 1) // 2, reviewed=True)
    if row.get("id") == "ref_b3b13b6011aacec55bc8bdb2168a14cd" and (p, s) == ("warlock", "il signore fatato") and source.get("verification") == "owner_rule_visual_20261231" and source.get("physicalPage") == 116 and _phb_reviewed_warlock_source(row, "2014", True):
        add({1: ["Luminescenza", "Sonno"], 2: ["Allucinazione di Forza", "Calmare Emozioni"], 3: ["Crescita Vegetale", "Intermittenza"], 4: ["Dominare Bestie", "Invisibilità Superiore"], 5: ["Dominare Persone", "Sembrare"]}, "expanded", (1, 2, 3, 4, 5), lambda n: n, expanded=True, reviewed=True)
    undead_source = _undead_undying_table_source(row, "2014")
    if undead_source:
        for spell_level, names in enumerate(_UNDEAD_UNDYING_TABLES[row["id"]][-1], 1):
            for name in names:
                grant(name, spell_level, 2 * spell_level - 1)
                tiers[-1].update(source=undead_source, mode="expanded")
    patron_source = _reviewed_tasha_patron_table_source(row, "2014")
    if patron_source:
        def patron_grant(name, spell_level, *, kind=None, **extra):
            grant(name, spell_level, (3, 5, 9, 13, 17)[spell_level - 1] if p == "artefice" else 2 * spell_level - 1, **extra)
            tiers[-1]["source"] = patron_source
            if p == "warlock":
                tiers[-1]["mode"] = "expanded"
            if kind:
                tiers[-1]["patronKind"] = kind
        if p == "artefice" and s == "armaiolo":
            for spell_level, names in enumerate(_TASHA_ARMORER_SPELLS, 1):
                for name in names:
                    patron_grant(name, spell_level)
        elif s == "l insondabile":
            for spell_level, names in enumerate(_TASHA_FATHOMLESS_SPELLS, 1):
                for name in names:
                    restriction = "water-elemental" if name == "Evoca Elementale" else "tentacle-appearance" if name == "Mano di Bigby" else None
                    patron_grant(name, spell_level, **({"spellVariant": restriction} if restriction else {}))
        elif s == "il genio":
            for patron_kind, names in _TASHA_GENIE_SPELLS.items():
                for spell_level, name in enumerate(names, 1):
                    patron_grant(name, spell_level, kind=patron_kind)
            patron_grant("Desiderio", 9)
    spirits_source = _reviewed_spirits_source(row, "2014")
    if spirits_source and p == "bardo" and s == "collegio degli spiriti" and row.get("id") == "ref_36405e1d41019559eca829559b482eec":
        grant("Guida", 0, 3)
        tiers[-1]["source"] = spirits_source
    lunar_source = _reviewed_lunar_source(row, "2014")
    if lunar_source and p == "stregone" and s == "stregoneria lunare":
        if row.get("id") == "ref_2175fa1b80537bb0803e1dce406f39fa":
            for class_level, names in _LUNAR_SPELLS.items():
                for name in names:
                    grant(name, (class_level + 1) // 2, class_level, originBonus=True)
                    tiers[-1]["source"] = lunar_source
        elif row.get("id") == "ref_5f3b3e74ba21d5c7c1c003999d4cd28b":
            grant("Fiamma Sacra", 0, 1, originBonus=True)
            tiers[-1]["source"] = lunar_source
    oath_source = _reviewed_tasha_paladin_source(row, "2014")
    oath_table = _TASHA_PALADIN_TABLES.get(row.get("id"))
    if oath_source and oath_table and p == "paladino" and s in ("giuramento delle sentinelle", "giuramento di gloria"):
        for class_level, names in oath_table.items():
            for name in names:
                grant(name, (class_level + 3) // 4, class_level)
                tiers[-1]["source"] = oath_source
    origin_table = _TASHA_SORCERER_ORIGIN_TABLES.get(name_key)
    origin_source = _reviewed_sorcerer_table_source(row, "2014")
    if origin_table and origin_source and p == "stregone" and s == origin_table[0]:
        for class_level, names in origin_table[3].items():
            for name in names:
                grant(name, (class_level + 1) // 2, class_level, originBonus=True)
                tiers[-1]["source"] = origin_source
        if s == "mente aberrante":
            grant("Scheggia della Mente", 0, 1, originBonus=True)
            tiers[-1]["source"] = origin_source
    druid_table = _TASHA_DRUID_CIRCLE_TABLES.get(name_key)
    druid_source = _reviewed_druid_circle_table_source(row, "2014")
    if druid_table and druid_source and p == "druido" and s == druid_table[0]:
        for class_level, names in druid_table[4].items():
            for name in names:
                grant(name, (class_level + 1) // 2, class_level)
                tiers[-1]["source"] = druid_source
        if s == "circolo delle spore":
            grant("Tocco Gelido", 0, 2)
            tiers[-1]["source"] = druid_source
    drake_source = _reviewed_drake_source(row, "2014")
    if drake_source and p in ("esploratore", "ranger") and s == "guardiano dei draghi" and name_key == "dono draconico":
        grant("Taumaturgia", 0, 3)
        tiers[-1]["source"] = drake_source
    ranger_table = _TASHA_RANGER_TABLES.get(name_key)
    ranger_source = _reviewed_ranger_source(row, "2014")
    if ranger_table and ranger_source and p in ("ranger", "esploratore") and s == ranger_table[0]:
        for class_level, names in ranger_table[3].items():
            for name in names:
                level = 0 if name == "Mano Magica" else 3 if name == "Evoca Folletto" else (class_level + 3) // 4
                grant(name, level, class_level)
                tiers[-1]["source"] = ranger_source
    if p == "druido" and s == "circolo delle stelle" and row.get("reference_type") == "subclass":
        grant("Guida", 0, 2, requires="star-map")
        grant("Dardo Tracciante", 1, 2, requires="star-map", freeFeature="star-bolt")
    if p == "warlock" and s == "il celestiale" and name_key == "trucchetti bonus celestiale":
        grant("Fiamma Sacra", 0, 1)
        grant("Luce", 0, 1)
    if p in ("esploratore", "ranger") and s == "cacciatore delle tenebre" and name_key == "magia del cacciatore delle tenebre":
        for spell_level, (class_level, name) in enumerate(((3, "Camuffare Se Stesso"), (5, "Trucco della Corda"), (9, "Paura"), (13, "Invisibilità Superiore"), (17, "Sembrare")), 1):
            grant(name, spell_level, class_level)
    if p in ("esploratore", "ranger") and s == "viandante dell orizzonte" and name_key == "magia del viandante dell orizzonte":
        for spell_level, (class_level, name) in enumerate(((3, "Protezione dal Bene e dal Male"), (5, "Passo Velato"), (9, "Velocità"), (13, "Esilio"), (17, "Cerchio di Teletrasporto")), 1):
            grant(name, spell_level, class_level)
    if p in ("esploratore", "ranger") and s == "uccisore di mostri" and name_key == "magia dell uccisore di mostri":
        for spell_level, (class_level, name) in enumerate(((3, "Protezione dal Bene e dal Male"), (5, "Zona di Verità"), (9, "Cerchio Magico"), (13, "Esilio"), (17, "Blocca Mostri")), 1):
            grant(name, spell_level, class_level)
    manual = REVIEWED_SPELL_TABLES.get(name_key)
    recovered_table_ids = {
        "incantesimi del dominio dell arcano": "ref_0d74c859e1078d82030e3c55e60d4415",
        "incantesimi del giuramento della corona": "ref_9254d7e221e8d665452c188712b23908",
        "incantesimi da apostata": "ref_39214d897a2d4f137fb86f83c1a73dd8",
    }
    # The recovered SCAG/DMG tables are accepted only from their exact
    # original owner-verified class-feature records, not a homonymous row.
    if name_key in recovered_table_ids and (row.get("id") != recovered_table_ids[name_key] or not _last_supplement_source(row, "2014")):
        manual = None
    if manual and (p, s) == manual[:2]:
        if manual[2]:
            add(manual[3], "expanded", (1, 2, 3, 4, 5), lambda n: n, expanded=True, reviewed=True)
        elif p == "chierico":
            add(manual[3], "prepared", (1, 3, 5, 7, 9), lambda n: (n + 1) // 2, reviewed=True)
        else:
            add(manual[3], "prepared", (3, 5, 9, 13, 17), lambda n: (n + 3) // 4, reviewed=True)
    return tiers


# Exact Spanish legacy aliases independently matched with already-reviewed
# canonical Italian PHB talents (original pages 165–170). Keep only the
# existing canonical selectable feat, never generate a second identity.
_PHB_FEAT_ALIASES = {
    # legacy name, Spanish page, canonical ID, canonical name, Italian page
    "ref_f1e7a5f2c75356e39eb0a014a319b092": ("sanatore", 346, "ref_976e9c8c24b853fbb26bf611034b9471", "guaritore", 167),
    "ref_dbedac1d6acd511ab3372f35a8951d03": ("maestro in armi pesanti", 344, "ref_00c81a6744e957b790ffccebf46d1213", "maestro d armi possenti", 168),
    "ref_1e6aebf96ddb540cb944d4afaa1c7cd4": ("leader ispiratore", 341, "ref_2b61a93886bf5a2699eb7c6a70494e11", "condottiero ispiratore", 167),
    "ref_2251f9ad60e7574ab93fb772a36a9f62": ("attaccante a carico", 337, "ref_054ec5ec76eacb12f6445fb21691bbf5", "carica", 166),
    "ref_a341a9a21472501d854bdbb9a3215047": ("maestro nelle armature medie", 343, "ref_0821f43c1ad5e30db064268fc6bcd37c", "maestro delle armature medie", 169),
    "ref_fb151a2b026f5196a06c23f7f77aa9a7": ("lanciator rituale", 341, "ref_583c5030fc565fc5abda750bdc69a946", "incantatore rituale", 168),
    "ref_ab8ee185ca465f8eaea21b22db277863": ("mente aguda", 345, "ref_eebbfa73a393f09638610c8fbd4db5c2", "mente acuta", 170),
    "ref_aef7179268a2526e95f401e296320229": ("attaccante selvaggio", 337, "ref_70e942efc0a3872d206f7ff3deffbde5", "aggressore selvaggio", 165),
    "ref_af51fb9939845061ae8c0977e0cbf875": ("moderatamente corazzato", 345, "ref_563281602bc25673bf27eef87b1bd8a1", "corazze medie", 167),
    "ref_4a1b547ed995596085e0fca4aede2278": ("leggermente corazzato", 342, "ref_8151fb72abfe5282835a9aacba40009e", "corazze leggere", 167),
    "ref_4c3ef11368db5bde9195236adf476b92": ("resistente", 346, "ref_96af98f47d866fe7e159a307f96b09ee", "resiliente", 170),
    "ref_553564b3570954cdb329e907b8e0c21e": ("maestro nelle armature pesanti", 343, "ref_3dccfa42757d2e6f21c2f2931e44f7c8", "maestro delle armature pesanti", 169),
    "ref_60c9e08321845e05883c30b54693b2ea": ("duro", 339, "ref_6a2e377711421dc2e8fc174e70209730", "robusto", 170),
    "ref_639810d6718d55fbab5bd5c21297ef4b": ("combattente con due armi", 338, "ref_3afdfe10af70525aa6bd777d07b40502", "combattente a due armi", 167),
    "ref_be1511df884f587aa8be81ccef694ed0": ("tiratore di prima", 347, "ref_cfcf6c43aaaa38cab94777a46b3bdc22", "tiratore scelto", 170),
    "ref_042af17cbf565296b42572e78a59f969": ("lanciator preciso", 341, "ref_b5873247ee9f72e59c73814c520c550a", "cecchino magico", 166),
    "ref_11345e95e120533b9afbe6b870dc8a41": ("esperto in balestre", 339, "ref_42bc8ba6276850688f97beb420626200", "esperto di balestre", 167),
    "ref_87697f1fad1f51d496cbe028e6ae60df": ("molto corazzato", 345, "ref_8bd6ab33c1435c8f9f57cacddd880c37", "corazze pesanti", 167),
    "ref_cb98029c34705315ab271883fafbdfe2": ("mobile", 345, "ref_ac02be9d222284a7b9a35f03a8b761ab", "mobilita", 170),
    "ref_ccc2561dd15a5f5a8b00738d38ed9332": ("inseguitore", 335, "ref_e99c61f39617de9498bac7b3bf797afe", "appostato", 165),
    "ref_d0138388200556fa98a1a02af421cd13": ("abile", 340, "ref_473dba944657cb9532db1d3ce56f148b", "abile", 165),
}


def _reviewed_phb_feat_alias(record, canonical_feats, edition):
    expected = _PHB_FEAT_ALIASES.get(record.get("id"))
    if edition != "2014" or not expected or record.get("reference_type") != "feat" or record.get("review_status") != "verified" or not reference_is_trusted(record):
        return False
    legacy_name, legacy_page, canonical_id, canonical_name, italian_page = expected
    canonical = canonical_feats.get(canonical_id)
    if not canonical or normalize_reference_name(str(record.get("name", ""))) != legacy_name or normalize_reference_name(str(canonical.get("name", ""))) != canonical_name:
        return False
    if not any(isinstance(ref, dict) and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("language") == "es" and ref.get("page") == legacy_page and ref.get("source_status") in (None, "active") and ref.get("ruleset") in (None, "2014") for ref in record.get("source_refs") or []):
        return False
    return bool(_source(canonical, edition)) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" and ref.get("page") == italian_page for ref in canonical.get("source_refs") or [])


def _historical_feat_support(record, canonical_feats):
    marker = (record.get("attributes") or {}).get("tomoForge_20261028_legacy_spanish_feat_support")
    if record.get("reference_type") != "feat" or not isinstance(marker, dict):
        return False
    if marker.get("excluded_from_cards_and_pending_only") is not True or marker.get("canonical_double_verified") is not True:
        return False
    canonical = canonical_feats.get(marker.get("canonical_Italian_feat_record_id"))
    if not canonical or canonical.get("id") == record.get("id"):
        return False
    return normalize_reference_name(canonical.get("name", "")) == normalize_reference_name(record.get("name", ""))


# Independently re-read owner's Italian Tasha original full rules on physical
# pages 37–42. Exact old records are retained; this read-only projection repairs
# their provenance, not their imported description or database metadata.
_TASHA_DRUID_REVIEWED = {
    "ref_f017c538e8699ff9add778bae72ec145": ("infestazione fungina", "circolo delle spore", 6, 40),
    "ref_4152462f6a4ddcb81d6b198033006451": ("alone di spore", "circolo delle spore", 2, 40),
    "ref_43b805569948480eb26a557b0abfdd68": ("diffusione di spore", "circolo delle spore", 10, 40),
    "ref_24e47f09b581ae4e9e4bdad9e630f6e4": ("corpo fungino", "circolo delle spore", 14, 40),
    "ref_5f524da6b87335fe82796a00e0bfd13a": ("entita simbiotica", "circolo delle spore", 2, 40),
    "ref_26409e7127ea94971704550914c7827a": ("carta celeste", "circolo delle stelle", 2, 40),
    "ref_6a1ce0026edc291e937c70cb204996a1": ("profezia cosmica", "circolo delle stelle", 6, 41),
    "ref_9849f8a69f106e3db35d8030a6309515": ("forma siderale", "circolo delle stelle", 2, 41),
    "ref_ff0b51b0f8343b35d06cd2d8d3c8b2d0": ("costellazioni scintillanti", "circolo delle stelle", 10, 42),
    "ref_de618cf0c1b18379115fbc07184442f0": ("manto di stelle", "circolo delle stelle", 14, 42),
    "ref_ca7edd2e3deab32696ee0316375da1b7": ("evocare spirito della fiamma", "circolo della fiamma", 2, 37),
    "ref_5d642435fe4a5fb4859529d17ebdd01c": ("legame migliorato", "circolo della fiamma", 6, 38),
    "ref_38023ef1fba55f44abc4a16c7412e6aa": ("fiamme cauterizzanti", "circolo della fiamma", 10, 38),
    "ref_781bd572218e01c43a8722923d461403": ("recupero ardente", "circolo della fiamma", 14, 39),
}


# Full sections reviewed from the same owner copy, physical pp.32–36.
# The Italian Sanctuary p.32 contains an evident wording discrepancy about
# frightened/charmed conditions; this restores the page, not that wording.
_TASHA_CLERIC_REVIEWED = {
    "ref_5cfb3019e08a500289c9d950530a8216": ("imbrigliare il potere divino", "", 2, 32),
    "ref_6643013eb5395afea515d37b3f2e9356": ("colpi benedetti", "", 8, 32),
    "ref_f3b425164b8cf57b89ed5047881865fd": ("legame protettivo", "dominio della pace", 6, 36),
    "ref_f9fd91605a4b6c97c469abf9cc922514": ("voce dell autorita", "dominio dell ordine", 1, 34),
    "ref_dba97b2079305b43ad2e40f8194e4069": ("strumento di pace", "dominio della pace", 1, 35),
    "ref_e73e363f7acd55789d1de0e0d9da9721": ("incanalare divinita santuario del crepuscolo", "dominio del crepuscolo", 2, 33),
    "ref_39a9d174e1691af9d0d50eb0b55fa9ca": ("incanalare divinita balsamo della pace", "dominio della pace", 2, 36),
    "ref_450a74d4ff0359e3b8f11340183cecc9": ("ira dell ordine", "dominio dell ordine", 17, 35),
    "ref_1d2551a566d9545b946fe6497bf5227e": ("incantesimi del dominio del crepuscolo", "dominio del crepuscolo", 1, 32),
    "ref_1dbd1b9c399dc0798d349ee3a33e445f": ("incarnazione della legge", "dominio dell ordine", 6, 34),
    "ref_6c203f1348fb235dd6523574ce1087c5": ("benedizione vigile", "dominio del crepuscolo", 1, 33),
    "ref_aebdee9e026f5b2cab5f01fa4903abcc": ("incantesimi del dominio dell ordine", "dominio dell ordine", 1, 34),
    "ref_b57a9396bb965f938d67333cce7a3e25": ("incanalare divinita pretesa dell ordine", "dominio dell ordine", 2, 34),
    "ref_b6cad766ea8a6fec28842940b6e435a3": ("sudario crepuscolare", "dominio del crepuscolo", 17, 33),
    "ref_52345c251f0859028464b2520afb9833": ("domini divini tasha", "", 1, 32),
    "ref_5ac366c17ced56e5b760a66e74d5e698": ("competenze bonus dominio dell ordine", "dominio dell ordine", 1, 34),
    "ref_5d063726bcde4e6fa771de69f98ed40e": ("legame espansivo", "dominio della pace", 17, 36),
    "ref_60eb355f0d3b5e0fb6463d0166dd2411": ("occhi della notte", "dominio del crepuscolo", 1, 33),
    "ref_be1729ebf7580f4d65cb4ee07d594c91": ("competenze bonus crepuscolo", "dominio del crepuscolo", 1, 33),
    "ref_c52cab1a9cdf5d7bae9ed70e768d5f16": ("incantesimi del dominio della pace", "dominio della pace", 1, 35),
    "ref_0235a1c9e1e57bb2edf83c9415f946cb": ("legame incoraggiante", "dominio della pace", 1, 36),
    "ref_1110c371bd0f5e9d9aa78b4915a27f4b": ("colpo divino crepuscolo", "dominio del crepuscolo", 8, 33),
    "ref_953a28539159df1e0f71a06ec7969072": ("passi nella notte", "dominio del crepuscolo", 6, 33),
    "ref_79ad36f61263b2f3f3e72ffe4646cf18": ("incantesimi potenti pace", "dominio della pace", 8, 36),
    "ref_7a91481a0b6fbe7606cf4b3356df79a1": ("colpo divino ordine", "dominio dell ordine", 8, 35),
    "ref_d4272c3cc05f5a7d8399bd16d1bbc614": ("trucchetti versatili", "", 4, 32),
}


# Full Italian original, physical pp.44–47, printed pp.43–46.
_TASHA_FIGHTER_REVIEWED = {
    "ref_185d677ea283f7d746964a0ccb092fbe": ("maestro delle rune", "cavaliere runico", 15, 46),
    "ref_67e1f534188c480fe8b9f3e66f345cdc": ("potere psionico guerriero psionico", "guerriero psionico", 3, 46),
    "ref_70fa333905379e8c0196c080ffdca3fc": ("colosso runico", "cavaliere runico", 18, 46),
    "ref_9f95f68f22e35341fa275aa50511f641": ("guardia mentale", "guerriero psionico", 10, 47),
    "ref_fc6791fa01cddc2c40b03058ecf154b0": ("baluardo della forza", "guerriero psionico", 15, 47),
    "ref_483a2e7de50bbe7f7ecb2e369fc2709d": ("competenze bonus cavaliere runico", "cavaliere runico", 3, 44),
    "ref_5e73fa4c7c6d5626ae2725475d6ae491": ("scudo mentale", "guerriero psionico", 10, 47),
    "ref_5feb0457df53f8800b2eb5e2e2f0e806": ("maestro della telecinesi", "guerriero psionico", 18, 47),
    "ref_c413cac772841d14aaf17d354037f419": ("intagliatore di rune", "cavaliere runico", 3, 44),
    "ref_7ba3b2202cd0bf33fd7f97174f5e4e0d": ("statura gigantesca", "cavaliere runico", 10, 45),
    "ref_c747bda71f2050258afa80701795f248": ("adepto telecinetico", "guerriero psionico", 7, 47),
    "ref_cf4e93679292880d0b53503a49820fc0": ("potenza del gigante", "cavaliere runico", 3, 45),
    "ref_d272abd74001e3c4c45a47167c7a255d": ("scudo runico", "cavaliere runico", 7, 45),
}
_TASHA_FIGHTER_NAMES = {
    "ref_9f95f68f22e35341fa275aa50511f641": "Scudo Mentale",
    "ref_7ba3b2202cd0bf33fd7f97174f5e4e0d": "Statura Torreggiante",
}


# Full Italian original, physical pp.25–27, printed pp.24–26.
_TASHA_BARBARIAN_REVIEWED = {
    "ref_e8b56fedd4c6839270fbbcd044c0a22e": ("magia corroborante", "cammino della magia selvaggia", 6, 27),
    "ref_3d7e9b21c06f217454bbc5ac22eb7304": ("chiamata alla caccia", "cammino della bestia", 14, 26),
    "ref_2464e64ecfbb04e0b30a0db7bf6315ea": ("consapevolezza magica", "cammino della magia selvaggia", 3, 26),
    "ref_fcdcce274d517d7a5d5c8273f7d57b3d": ("impeto selvaggio", "cammino della magia selvaggia", 3, 26),
    "ref_fedf42de7dd72c38cf25ac89e1fa380b": ("impeto controllato", "cammino della magia selvaggia", 14, 27),
    "ref_a706139b87a35d3bb03a4aba04f09daa": ("cammini primordiali tasha", "", 3, 25),
    "ref_63c228a9f9dcda72b8bb501e31d912ad": ("anima bestiale", "cammino della bestia", 6, 26),
    "ref_b86a4cd080c3f23ba83c06e929191840": ("forma della bestia", "cammino della bestia", 3, 25),
    "ref_bc9956f3adea5beaa2c82c4f1a27c968": ("balzo istintivo", "", 7, 25),
    "ref_12433338657010aded2e5f6301ca0015": ("reazione instabile", "cammino della magia selvaggia", 10, 27),
    "ref_1382c38b07426e0c13e30fec7fe737eb": ("furia contagiosa", "cammino della bestia", 10, 26),
    "ref_8c6112a8c1395e4a8044e4f0e42b28f4": ("conoscenza primordiale", "", 3, 25),
}


# Full Italian original, physical pp.28–31, printed pp.27–30.
_TASHA_BARD_REVIEWED = {
    "ref_ed2cf0026d7b5b09825d300fedd1fc1d": ("crescendo creativo", "collegio della creazione", 14, 31),
    "ref_fabdc362268b7200e19fc13c93193172": ("ispirazione contagiosa", "collegio dell eloquenza", 14, 30),
    "ref_da74ddabf2914a6e9091e69e33c4c3dd": ("incantesimi del bardo aggiuntivi", "", 1, 28),
    "ref_43c8e339846c9f1afcbbf690ba99c693": ("arte oratoria", "collegio dell eloquenza", 3, 29),
    "ref_1ef2bdc9e93349b04e58b157ac849052": ("compimento della creazione", "collegio della creazione", 3, 30),
    "ref_b3feb2f99f0a7146242d7f56549ded9f": ("granello di potenziale", "collegio della creazione", 3, 30),
    "ref_5fe8c46407f726ce7281759ea9b965e6": ("creazione animata", "collegio della creazione", 6, 30),
    "ref_7b408a4ac2e388a3a9ab0c90cf33ffdf": ("ispirazione infallibile", "collegio dell eloquenza", 6, 29),
    "ref_7caa93a8348f52c07fb973fc4a51f40c": ("parole inquietanti", "collegio dell eloquenza", 3, 29),
    "ref_7f7966c49d1ccf4a8b9753f5f46d11ac": ("linguaggio universale", "collegio dell eloquenza", 6, 29),
}


# Full Italian original, physical pp.49–52, printed pp.48–51.
_TASHA_ROGUE_REVIEWED = {
    "ref_3ba04d8927ffea46460ee1dbc9f5aeb9": ("lamenti dalla tomba", "fantasma", 3, 50),
    "ref_71294786a45b9a016ac831d55ca37ab9": ("pegni dei defunti", "fantasma", 9, 50),
    "ref_fe062fcd83d5666f2562393ec85cd75a": ("compagno della morte", "fantasma", 17, 51),
    "ref_abe73098301726e723f04d794efc01ab": ("velo psichico", "lama spirituale", 13, 52),
    "ref_5970d5a8df885a4fa8187d540ae71430": ("mira ferma", "", 3, 49),
    "ref_63df2c0a0fad3568eea4de0f37dcf367": ("lame psichiche", "lama spirituale", 3, 52),
    "ref_653651685eb7e131fdcb1563824c66ed": ("sussurri dei morti", "fantasma", 3, 50),
    "ref_bb9fdbb03c81a6e70ef5b60d5ae93bab": ("cammino fantasma", "fantasma", 13, 51),
    "ref_bd3bb8804dcc93ce91e1f3551f390de9": ("potere psionico lama spirituale", "lama spirituale", 3, 51),
    "ref_c642786cce95d0558c3c2fdd6a07555b": ("squarciare la mente", "lama spirituale", 17, 52),
    "ref_93a5df662e02f79dabff3d213bb5ed40": ("lame dell anima", "lama spirituale", 9, 52),
}


# Full Italian original, physical pp.53–56, printed pp.52–55.
_TASHA_WIZARD_REVIEWED = {
    "ref_9d1876cdefdeca3179519c38ee6a4809": ("comunione con il testo", "ordine degli scribi", 14, 56),
    "ref_9edba6cc94e43b4919e1b03b5b7eb2e6": ("libro degli incantesimi risvegliato", "ordine degli scribi", 2, 55),
    "ref_b4eaf16b53e2ab3a3b106c7544a6063b": ("canzone di difesa", "canto della lama", 10, 54),
    "ref_531b145ef94b57efac1507f603857fb5": ("arte della guerra e del canto", "canto della lama", 2, 53),
    "ref_642035fe11b07bd1de5f1614a180454d": ("calamo incantato", "ordine degli scribi", 2, 55),
    "ref_64f848d316d7cb6aad8c19a65300f3c7": ("canzone di vittoria", "canto della lama", 14, 54),
    "ref_bb63bb1091f8b1ddf9ce0130cc40a4e9": ("attacco extra canto della lama", "canto della lama", 6, 54),
    "ref_bf72130d2d81525699722d1c2fe8dbce": ("tradizioni arcane tasha", "", 2, 53),
    "ref_8c74c6df72bfd004db50714afb253e74": ("scrivano arcano", "ordine degli scribi", 10, 56),
    "ref_8d0960544e974a165c539cce76264bdb": ("mente manifesta", "ordine degli scribi", 6, 55),
}


# Full Italian original, physical pp.14–19, printed pp.13–18.
_TASHA_ARTIFICER_REVIEWED = {
    "ref_ed8a6f86c4755605a69150e979e1537b": ("specializzazione da artefice", "", 3, 14),
    "ref_f949e6b8190556dbb4253830c4de1437": ("armatura perfezionata", "armaiolo", 15, 18),
    "ref_4620d3150d62560487f1859237ec988b": ("arma da fuoco arcana", "artigliere", 5, 19),
    "ref_6c3e2081065c592cb5c5fd6c1a382764": ("lo strumento piu adatto", "", 3, 14),
    "ref_a2852fbe25bf5b85a80d0206e0c1683a": ("lampo di genio", "", 7, 14),
    "ref_b50e8ac8a48b544783cf7f58e4ea4960": ("adepto degli oggetti magici", "", 10, 14),
    "ref_504030bbb008c2c0ba143076460c677c": ("attacco extra armaiolo", "armaiolo", 5, 17),
    "ref_2808534b1ac7a44398769755612e3763": ("modello di armatura", "armaiolo", 3, 17),
    "ref_2d56b69c9dbc4b9e5ee325633eadeab8": ("incantesimi dell armaiolo", "armaiolo", 3, 16),
    "ref_90e1472e7b062bf203e39aa579e5f2ba": ("modifiche all armatura", "armaiolo", 9, 18),
    "ref_920ad549963a5c90a7db052dbafc2360": ("maestro degli oggetti magici", "", 18, 15),
    "ref_78d95cb9ff64e31fc3a8f50a4fe85eeb": ("strumenti del mestiere armaiolo", "armaiolo", 3, 16),
    "ref_7b24b84abe825f50af339d3916143f21": ("sapiente degli oggetti magici", "", 14, 15),
    "ref_7fcc86fba68cc0d2d839cd4f994399ab": ("armatura arcana", "armaiolo", 3, 16),
    "ref_ca6b2670f15f51a9bb091159d1d766a9": ("maestria negli strumenti", "", 6, 14),
}


# Full Italian original, physical pp.72–74, printed pp.71–73.
_TASHA_SORCERER_REVIEWED = {
    "ref_1b9cfab653ee51f798904574d4df38f0": ("difese psichiche", "mente aberrante", 6, 74),
    "ref_221b75d1d913754f3695d4f9af68d2dd": ("ripristino dell equilibrio", "anima meccanica", 1, 72),
    "ref_72ef29dbf792746e0808ecce27541c96": ("implosione distorcente", "mente aberrante", 18, 74),
    "ref_9d8e64e613b25a16b6c329ed696746a1": ("rivelazione della carne", "mente aberrante", 14, 74),
    "ref_aa7ddecb31d52dd9ac45b0bc410c7bca": ("stregoneria psionica", "mente aberrante", 6, 74),
    "ref_ab390ade78e67d44bd32c6018e135a46": ("bastione della legge", "anima meccanica", 6, 72),
    "ref_51652363afad7e063f51f1100db371b1": ("trance dell ordine", "anima meccanica", 14, 72),
    "ref_ca59a57c4de7e75fe05289f8df9f0b31": ("conversazione telepatica", "mente aberrante", 1, 73),
    "ref_ce164571eacc6e6750343e33c9d79e7a": ("cavalleria meccanica", "anima meccanica", 18, 72),
}


# Italian original physical pp.77–80, printed pp.76–79. These exact
# legacy Warlock rows used heading-only metadata without the document SHA.
# Identity, provenance range and the actual owner's PDF were independently
# checked; do not extend the exception to any other record.
_TASHA_WARLOCK_REVIEWED = {
    # feature name, subclass, class level, physical start, physical end
    "ref_1fb92e8a117b7aeebc633562f51965c4": ("immersione insondabile", "l insondabile", 14, 80, 80),
    "ref_abf25e78885a5218a17f1d50a7ff372e": ("anima oceanica", "l insondabile", 6, 79, 79),
    "ref_4d9bfa26ac2c5c50a2c9e925f20bcd55": ("dono del mare", "l insondabile", 1, 79, 79),
    "ref_5b27f2ccb67597f9ef35e6e0cd200f06": ("spirale guardiana", "l insondabile", 6, 79, 79),
    "ref_60748a88d7c45feba12dce23365476ff": ("patrono ultraterreno tasha", "", 1, 77, 77),
    "ref_c0aa68f6382bb1131ec39000fd88600e": ("incantesimi aggiuntivi dell insondabile", "l insondabile", 1, 79, 79),
    "ref_148b2c5ecb4550a7a89b8bdd17bbfc00": ("santuario del recipiente", "il genio", 10, 78, 78),
    "ref_2d254a1af1bca92c0b25d8fdf3c38ce3": ("desiderio limitato", "il genio", 14, 78, 78),
    "ref_8e4086b701a2f4c5723b34ff8c9c7a3a": ("presa dei tentacoli", "l insondabile", 10, 80, 80),
    "ref_8e82df2ed13831b0c062a665431df759": ("tentacoli delle profondita", "l insondabile", 1, 79, 79),
    "ref_902523567c87030f0af344737d9414ac": ("recipiente del genio", "il genio", 1, 77, 78),
    "ref_cff64df99ba433e4b7e52fc730e79f78": ("lista ampliata degli incantesimi del genio", "il genio", 1, 77, 77),
    "ref_d0324dea86ab550fa92ccb3387f23f09": ("dono elementale", "il genio", 6, 78, 78),
}


def _tasha_reviewed_warlock_source(row, edition):
    expected = _TASHA_WARLOCK_REVIEWED.get(row.get("id"))
    if edition != "2014" or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, physical, end = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != "warlock" or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        heading = ref.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf" and ref.get("sha256") in (None, "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e") and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == physical and ref.get("physical_page_end") == end
        imported = row.get("id") in {"ref_abf25e78885a5218a17f1d50a7ff372e", "ref_4d9bfa26ac2c5c50a2c9e925f20bcd55", "ref_60748a88d7c45feba12dce23365476ff", "ref_148b2c5ecb4550a7a89b8bdd17bbfc00", "ref_d0324dea86ab550fa92ccb3387f23f09"} and ref.get("filename") == "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf" and ref.get("page") == physical
        if heading or imported:
            return {"title": "Calderone Omnicomprensivo di Tasha", "page": physical - 1, "physicalPage": physical, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian original Tasha physical 57 and 67, printed 56 and 66.
_TASHA_LAST_REVIEWED = {
    "ref_9efb21ccb1415f3b8fd501205d1f101f": ("tradizioni monastiche tasha", "monaco", "", 3, 57),
    "ref_057256bd8e005238a89d7c7e7b3750eb": ("mira focalizzata", "monaco", "", 5, 57),
    "ref_787d3b4143665c8184c0019de028e2e0": ("marea avvolgente", "esploratore", "custode degli sciami", 7, 67),
    "ref_9bd43a41d1a5522299c1253844e72591": ("sciame possente", "esploratore", "custode degli sciami", 11, 67),
}


def _tasha_last_source(row, edition):
    expected = _TASHA_LAST_REVIEWED.get(row.get("id"))
    if edition != "2014" or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, parent, subclass, level, physical = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != parent or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    if any(isinstance(ref, dict) and ref.get("filename") == "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf" and ref.get("page") == physical and ref.get("source_status") in (None, "active") and ref.get("ruleset") in (None, "2014") for ref in row.get("source_refs") or []):
        return {"title": "Calderone Omnicomprensivo di Tasha", "page": physical - 1, "physicalPage": physical, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


def _tasha_reviewed_class_source(row, edition):
    expected = _TASHA_DRUID_REVIEWED.get(row.get("id")) or _TASHA_CLERIC_REVIEWED.get(row.get("id")) or _TASHA_FIGHTER_REVIEWED.get(row.get("id")) or _TASHA_BARBARIAN_REVIEWED.get(row.get("id")) or _TASHA_BARD_REVIEWED.get(row.get("id")) or _TASHA_ROGUE_REVIEWED.get(row.get("id")) or _TASHA_WIZARD_REVIEWED.get(row.get("id")) or _TASHA_ARTIFICER_REVIEWED.get(row.get("id")) or _TASHA_SORCERER_REVIEWED.get(row.get("id"))
    parent = "chierico" if row.get("id") in _TASHA_CLERIC_REVIEWED else "guerriero" if row.get("id") in _TASHA_FIGHTER_REVIEWED else "barbaro" if row.get("id") in _TASHA_BARBARIAN_REVIEWED else "bardo" if row.get("id") in _TASHA_BARD_REVIEWED else "ladro" if row.get("id") in _TASHA_ROGUE_REVIEWED else "mago" if row.get("id") in _TASHA_WIZARD_REVIEWED else "artefice" if row.get("id") in _TASHA_ARTIFICER_REVIEWED else "stregone" if row.get("id") in _TASHA_SORCERER_REVIEWED else "druido"
    if edition != "2014" or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, physical = expected
    a = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != parent or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or a.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        original = ref.get("filename") == "Calderone-Omnicomprensivo-di-TASHA.pdf" and ref.get("sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e" and ref.get("physical_page_start") == physical
        imported = (row.get("id") in _TASHA_CLERIC_REVIEWED or row.get("id") in _TASHA_FIGHTER_REVIEWED or row.get("id") in _TASHA_BARBARIAN_REVIEWED or row.get("id") in _TASHA_BARD_REVIEWED or row.get("id") in _TASHA_ROGUE_REVIEWED or row.get("id") in _TASHA_WIZARD_REVIEWED or row.get("id") in _TASHA_ARTIFICER_REVIEWED or row.get("id") in _TASHA_SORCERER_REVIEWED or row.get("id") in {"ref_5d642435fe4a5fb4859529d17ebdd01c", "ref_38023ef1fba55f44abc4a16c7412e6aa"}) and ref.get("filename") == "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf" and ref.get("page") == physical
        if original or imported:
            return {"title": "Calderone Omnicomprensivo di Tasha", "page": physical - 1, "physicalPage": physical, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian owner's PHB, visual comparison pp.66–69 with the exact legacy
# Spanish imports. Retain the immutable reference ID, use Italian page and
# canonical feature name only after matching provenance and class level.
_PHB_DRUID_REVIEWED = {
    "ref_f2c3edc45042223aaa3fef416faced41": ("incantesimi del circolo 3 livello", "circolo della terra", 3, 133, 68, None),
    "ref_f454c0444a5e15ae36e3a74dbd4f905b": ("trucchetto bonus terra", "circolo della terra", 2, 132, 68, "Trucchetto Bonus"),
    "ref_f58d55b6e4a499c4e59ab4fcd8ccb19f": ("mille forme", "circolo della luna", 14, 135, 69, None),
    "ref_e76e06614c7e5a1ebc36df12d59d197f": ("arcidruido", "", 20, 132, 67, None),
    "ref_19ed15c52c805706811cb8cac9f08df0": ("forma selvatica", "", 2, 130, 66, None),
    "ref_fb21c5f499d3f9e11cc5dfd5006ee13a": ("incantesimi del circolo 7 livello", "circolo della terra", 7, 133, 68, None),
    "ref_b694efa47af38f2b0274e42a1b009f3f": ("incantesimi del circolo 9 livello", "circolo della terra", 9, 133, 68, None),
    "ref_485d3ce21f676a3b6887315d754eb61f": ("protezione della natura", "circolo della terra", 10, 133, 69, "Interdizione della Natura"),
    "ref_58a9a0c92fbb259e908a15096e847caf": ("passo della terra", "circolo della terra", 6, 133, 69, "Andatura sul Territorio"),
    "ref_c58bd8eeb5b053701343ab1d4fd0bf64": ("incantesimi del circolo 5 livello", "circolo della terra", 5, 133, 68, None),
    "ref_0f52cccd943d53ad95ea2b71eac07445": ("circolo druidico", "", 2, 131, 67, None),
    "ref_38e75332b0473d3a96b4105107b5e7a7": ("colpo primordiale", "circolo della luna", 6, 135, 69, None),
    "ref_87ed06896b18416ea1dac2cae08675fd": ("santuario della natura", "circolo della terra", 14, 134, 69, "Rifugio della Natura"),
    "ref_7dfda7f6add18773c4b42e58287fed40": ("forma selvatica da combattimento", "circolo della luna", 2, 134, 69, None),
    "ref_84e62d94c9e25741677e1dbedad66e4b": ("forme del circolo", "circolo della luna", 2, 134, 69, None),
    "ref_d5d8ced3bf4a595031405d35c7bd7b02": ("recupero naturale", "circolo della terra", 2, 133, 68, None),
    "ref_d7ebb02a734665655e22a7cb0101aeab": ("forma selvatica elementale", "circolo della luna", 10, 135, 69, None),
}


def _phb_reviewed_druid_source(row, edition, owner_phb):
    expected = _PHB_DRUID_REVIEWED.get(row.get("id"))
    if edition != "2014" or not owner_phb or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, legacy_page, italian_page, _ = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != "druido" or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        heading = ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf" and ref.get("source_role") == "owner_original_Spanish_PDF_verified" and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == legacy_page
        imported = ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("language") == "es" and ref.get("page") == legacy_page
        if heading or imported:
            return {"title": "Manuale del Giocatore", "page": italian_page, "physicalPage": italian_page, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian owner's PHB, original rule pages 97–101, matched against
# the exact legacy Spanish inventory. Preserve the selected historical subclass
# ID and expose canonical Italian feature labels without altering stored cards.
_PHB_PALADIN_REVIEWED = {
    "ref_f6643ae600785afb8fdd788cd7cf3006": ("giuramento sacro", "", 3, 209, 98, None),
    "ref_dfbdded6260f5827e4888d2a622fc287": ("campione antico", "giuramento degli antichi", 20, 216, 100, "Campione degli Antichi"),
    "ref_e350d1c2d05d557ee172eebd795fd171": ("incanalare divinita ira della natura", "giuramento degli antichi", 3, 215, 100, "Incanalare Divinità: Collera della Natura"),
    "ref_e475f72aa97db79366687dffdb415563": ("nimbo sacro", "giuramento di dedizione", 20, 213, 99, "Nube Sacra"),
    "ref_e8917e0dfa2af825f00a49846d2579fd": ("aura di devozione ampliamento", "giuramento di dedizione", 18, 213, 99, None),
    "ref_3baab0f8190e6e92d5a716947b88975e": ("incanalare divinita scacciare gli infedeli", "giuramento degli antichi", 3, 215, 100, None),
    "ref_45c13e4cd6065b8a8b5e7aac553668cd": ("tocco purificatore", "", 14, 211, 98, None),
    "ref_a36bf08e7dc368612dca5731f0e8e488": ("incanalare divinita arma sacra", "giuramento di dedizione", 3, 212, 99, "Incanalare Divinità: Arma Consacrata"),
    "ref_abca920a45a1a114f13bfcd6b9cced8e": ("incantesimi del giuramento degli antichi", "giuramento degli antichi", 3, 214, 100, None),
    "ref_b46d6870005551b0936110ca318f854d": ("sentinella imperitura", "giuramento degli antichi", 15, 215, 100, None),
    "ref_5e4c198cd3843f0e25b95ce092a4c166": ("incanalare divinita voto di inimicizia", "giuramento di vendetta", 3, 217, 101, "Incanalare Divinità: Giuramento di Inimicizia"),
    "ref_b862c1cf0e5164afb3b10a9690f2c479": ("aura di devozione", "giuramento di dedizione", 7, 213, 99, None),
    "ref_c0a0b6630680ff2e008d70fac149c3ad": ("incantesimi del giuramento di devozione", "giuramento di dedizione", 3, 212, 99, None),
    "ref_c4fc229311cd57d785c676a7c4936749": ("angelo vendicatore", "giuramento di vendetta", 20, 218, 101, None),
    "ref_c61fa78e337940d1b7aa1c7cb8cd08de": ("vendicatore implacabile", "giuramento di vendetta", 7, 218, 101, None),
    "ref_0430ec3aba67b73f420d245aefb91c37": ("incantesimi del giuramento di vendetta", "giuramento di vendetta", 3, 217, 101, None),
    "ref_2e0c6aae30588f0f9c7476f28c1ef294": ("aura di interdizione", "giuramento degli antichi", 7, 215, 100, None),
    "ref_9381d7bc860edf5fe90930a9e127ce8a": ("incanalare divinita abiurare nemico", "giuramento di vendetta", 3, 217, 101, None),
    "ref_7a204023da1dc05c2a7a75728e58a912": ("incanalare divinita scacciare gli impuri", "giuramento di dedizione", 3, 212, 99, "Incanalare Divinità: Scacciare i Sacrileghi"),
    "ref_82d0e8b1e1cedb204680dde52fe1787d": ("purezza di spirito", "giuramento di dedizione", 15, 213, 99, None),
    "ref_cc98cf5f43015452bfe9abbb00966c8e": ("imporre le mani", "", 1, 207, 97, "Imposizione delle Mani"),
    "ref_ccfe82bc2777b8efd4566874ff025c3b": ("anima vendicativa", "giuramento di vendetta", 15, 218, 101, "Anima di Vendetta"),
}


def _phb_reviewed_paladin_source(row, edition, owner_phb):
    expected = _PHB_PALADIN_REVIEWED.get(row.get("id"))
    if edition != "2014" or not owner_phb or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, legacy_page, italian_page, _ = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != "paladino" or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        heading = ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf" and ref.get("source_role") == "owner_Spanish_original_pdf_checked" and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == legacy_page and ref.get("physical_page_end") == legacy_page
        imported = ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("language") == "es" and ref.get("page") == legacy_page
        if heading or imported:
            return {"title": "Manuale del Giocatore", "page": italian_page, "physicalPage": italian_page, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian owner's PHB, original rule pages 58–63; the legacy catalogue
# supplied exact source IDs with several different documented review roles.
_PHB_CLERIC_REVIEWED = {
    # name, subclass, class level, Spanish physical page, Italian page, alias, role
    "ref_d9465f49fbdbcf9d21cbf535eb511e44": ("discepolo della vita", "dominio della vita", 1, 123, 63, None, "owner_Spanish_original_pdf_checked"),
    "ref_1bcc2c540f5d175c3d59acf47e0763db": ("incantesimi del dominio della tempesta", "dominio della tempesta", 1, 122, 63, None, "owner_PHB2014_original_Spanish_crosscheck"),
    "ref_6f972ab87be55536b63ad7b13b1ba989": ("benedizione dell ingannatore", "dominio dell inganno", 1, 117, 61, None, "import"),
    "ref_7253c20d86382916d0f54e98cfb0737e": ("incantesimi potenti conoscenza", "dominio della conoscenza", 8, 116, 60, "Incantesimi Potenti", "owner_Spanish_original_pdf_page_review"),
    "ref_7656b3e1ed6da030ef94d8adea4439a3": ("colpo divino vita", "dominio della vita", 8, 124, 63, "Colpo Divino", "owner_Spanish_original_pdf_checked"),
    "ref_fc9f5c28f1cb40195d96156209582196": ("sacerdote guerriero", "dominio della guerra", 1, 119, 60, "Sacerdote di Guerra", "owner_PHB2014_original_Spanish_crosscheck"),
    "ref_ffa8aa3d73bb5afc8f17bd9ac24101cf": ("competenza aggiuntiva natura", "dominio della natura", 1, 121, 62, "Competenza Bonus", "import"),
    "ref_abb5710d69c681e10e7ff53cb40b8db1": ("visioni del passato", "dominio della conoscenza", 17, 117, 60, None, "owner_Spanish_original_pdf_page_review"),
    "ref_abf95d32488c4fee2fb51c573ef40dae": ("competenza bonus vita", "dominio della vita", 1, 123, 63, "Competenza Bonus", "owner_Spanish_original_pdf_checked"),
    "ref_b665a09df19f5d49bbc4c08d6a9e8cf6": ("incantesimi del dominio della vita", "dominio della vita", 1, 124, 63, None, "owner_original_PDF_rules_checked"),
    "ref_b861259d788d5a62a146ffcdb5601100": ("dominio divino", "", 1, 112, 58, None, "import"),
    "ref_c103df4aa7845522a6051d99f8aaa3f9": ("colpo divino natura", "dominio della natura", 8, 122, 62, "Colpo Divino", "import"),
    "ref_110b06afe8cb228fd43e78a2499a9494": ("guaritore benedetto", "dominio della vita", 6, 124, 63, None, "owner_Spanish_original_pdf_checked"),
    "ref_2a3f226b30b65e73ad619896f57e533d": ("distruggere morti viventi", "", 5, 114, 59, "Distruggere Non Morti", "import"),
    "ref_315c97ac8da65a0163d4621d27bdb314": ("incanalare divinita leggere i pensieri", "dominio della conoscenza", 6, 115, 60, "Incanalare Divinità: Lettura del Pensiero", "owner_Spanish_original_pdf_page_review"),
    "ref_331d022b7940d709724b7d62561ecc50": ("guarigione suprema", "dominio della vita", 17, 124, 63, None, "owner_Spanish_original_pdf_checked"),
    "ref_92320ffedc5a58b2b11b47048ef28684": ("trucchetto aggiuntivo e fulgore protettivo", "dominio della luce", 1, 120, 62, "Trucchetto Bonus e Lampo di Interdizione", "import"),
    "ref_80349f0c5096755981bb0ad1d1cb9d86": ("incanalare divinita preservare vita", "dominio della vita", 2, 123, 63, None, "owner_Spanish_original_pdf_checked"),
    "ref_cf62a9a9994551abbbb0d179a915bd39": ("intercessione divina", "", 10, 114, 59, "Intervento Divino", "import"),
}


def _phb_reviewed_cleric_source(row, edition, owner_phb):
    expected = _PHB_CLERIC_REVIEWED.get(row.get("id"))
    if edition != "2014" or not owner_phb or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, legacy_page, italian_page, _, role = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != "chierico" or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        heading = role != "import" and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf" and ref.get("source_role") == role and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == legacy_page and ref.get("physical_page_end") == legacy_page
        if role == "owner_PHB2014_original_Spanish_crosscheck":
            heading = heading and ref.get("sha256") == "22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad"
        imported = role == "import" and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("language") == "es" and ref.get("page") == legacy_page
        if heading or imported:
            return {"title": "Manuale del Giocatore", "page": italian_page, "physicalPage": italian_page, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian owner's PHB, original rule pages 85–88.
_PHB_WIZARD_REVIEWED = {
    "ref_f65d25a12671eeba3966cb885ff628a3": ("presagio superiore", "scuola di divinazione", 14, 181, 86, "Portento Superiore"),
    "ref_3b28e4f57e25455aeb48b37534440ce1": ("adivinazione esperta", "scuola di divinazione", 6, 180, 86, "Divinazione Esperta"),
    "ref_402a438bb4440f5e4118fe1393d371d6": ("ammaliamento condiviso", "scuola di ammaliamento", 10, 183, 85, None),
    "ref_1722bb7c754a7a72b511c46f552bc2eb": ("presagio", "scuola di divinazione", 2, 180, 86, "Portento"),
    "ref_706ec4c9a7a67175c751190ba449e93d": ("mutaforma", "scuola di trasmutazione", 10, 188, 88, None),
    "ref_a980d8d817692dd96e159a1c748e5e14": ("fascino istintivo", "scuola di ammaliamento", 6, 183, 85, None),
    "ref_4d8db2f500ffa5c07342390a0e9a6596": ("alchimia minore", "scuola di trasmutazione", 2, 187, 88, None),
    "ref_b771a45dffae8cdb6faee9dc112f2a3f": ("alterare ricordi", "scuola di ammaliamento", 14, 183, 85, None),
    "ref_c029a49630668b21e24df9a05ed05405": ("maestro trasmutatore", "scuola di trasmutazione", 14, 188, 88, None),
    "ref_2a69218e4926dc5f8f03feb5fd5e3005": ("sguardo ipnotico", "scuola di ammaliamento", 2, 182, 85, None),
    "ref_2cffa89baafba72461d3c73e2ed5cb19": ("pietra del trasmutatore", "scuola di trasmutazione", 6, 187, 88, None),
    "ref_90dc07a6b1b06d842e93d49e821c68f7": ("esperto di trasmutazione", "scuola di trasmutazione", 2, 187, 88, "Trasmutatore Sapiente"),
    "ref_d128c720fa1b6bbb4c0fed59cae0f4a3": ("esperto di divinazione", "scuola di divinazione", 2, 180, 86, "Divinatore Sapiente"),
    "ref_d43bfe56e4d62ed14004da309ebdca19": ("esperto di ammaliamento", "scuola di ammaliamento", 2, 182, 85, "Ammaliatore Sapiente"),
}


def _phb_reviewed_wizard_source(row, edition, owner_phb):
    expected = _PHB_WIZARD_REVIEWED.get(row.get("id"))
    if edition != "2014" or not owner_phb or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, legacy_page, italian_page, _ = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != "mago" or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        if ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf" and ref.get("source_role") == "owner_Spanish_original_pdf_checked" and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == legacy_page and ref.get("physical_page_end") == legacy_page:
            return {"title": "Manuale del Giocatore", "page": italian_page, "physicalPage": italian_page, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian owner's PHB, original rule pages 115–118.
_PHB_WARLOCK_REVIEWED = {
    "ref_df5a43f8b310b50b5f06f6578ee8608f": ("lista ampliata degli incantesimi grande antico", "il grande antico", 1, 100, 118, "Lista Ampliata degli Incantesimi", "owner_Spanish_original_pdf_checked"),
    "ref_3950686d9962575fa6b68fdcc95008fe": ("invocazioni sovrannaturali", "", 2, 96, 115, "Suppliche Occulte", "import"),
    "ref_462dd25c1cf27ffb9f5f6fe3da596c89": ("scagliare all inferno", "l immondo", 14, 100, 117, None, "owner_Spanish_original_pdf_page_review"),
    "ref_17d697f4edcf3651d083a4ae55491853": ("lista ampliata degli incantesimi dell immondo", "l immondo", 1, 99, 117, "Lista Ampliata degli Incantesimi", "owner_Spanish_original_pdf_page_review"),
    "ref_24f83bd9a8585d78a3c5728c42cf9174": ("magia del patto", "", 1, 95, 115, None, "import"),
    "ref_253a10a037eead60868f756356a41ca7": ("scudo dei pensieri", "il grande antico", 10, 101, 118, "Scudo del Pensiero", "owner_Spanish_original_pdf_checked"),
    "ref_73a5d34fde1e403c290e3ede27aa4c93": ("fortuna dell oscuro", "l immondo", 6, 99, 117, None, "owner_Spanish_original_pdf_page_review"),
    "ref_9ae1dcd3eaa41668d73a5932a0ba5486": ("resilienza infernale", "l immondo", 10, 99, 117, "Resilienza Immonda", "owner_Spanish_original_pdf_page_review"),
    "ref_b1c587bfff49e25d0263223d210f9bce": ("delirio oscuro", "il signore fatato", 14, 103, 117, None, "Spanish_2014_original_PHB_source_checked"),
    "ref_b3b13b6011aacec55bc8bdb2168a14cd": ("lista ampliata degli incantesimi del signore fatato", "il signore fatato", 1, 102, 116, "Lista Ampliata degli Incantesimi", "owner_PHB2014_original_Spanish_crosscheck"),
    "ref_5a4dc76f27cb540bbe12839cb292824c": ("mente illuminata", "il grande antico", 1, 101, 118, "Mente Risvegliata", "import"),
    "ref_5c1d6b6a280cf158eef146a30cdc1661": ("fuga nebbiosa", "il signore fatato", 6, 103, 117, "Fuga Velata", "Spanish_2014_original_PHB_source_checked"),
    "ref_29f93acd2041565601034e23b63052bc": ("interdizione entropica", "il grande antico", 6, 101, 118, None, "owner_Spanish_original_pdf_checked"),
    "ref_940cf1e2acef5690aa89d7c26d6f5449": ("maestro sovrannaturale", "", 20, 99, 116, "Maestro dell'Occulto", "import"),
    "ref_7d2157c21b455e0195caa98528df9e4a": ("filo assetato", "", 5, 105, 118, "Lama Assetata", "import"),
    "ref_80c3cf51618de7d7df610e987240bcf8": ("difese seducenti", "il signore fatato", 10, 103, 117, None, "Spanish_2014_original_PHB_source_checked"),
    "ref_8641919a940e5a1790e54746a6160332": ("presenza fatata", "il signore fatato", 1, 102, 116, None, "import"),
    "ref_c8bd5f5dd7bf5ffda8bda250c870a26d": ("benedizione del buio", "l immondo", 1, 100, 117, "Benedizione dell'Oscuro", "import"),
}


def _phb_reviewed_warlock_source(row, edition, owner_phb):
    expected = _PHB_WARLOCK_REVIEWED.get(row.get("id"))
    if edition != "2014" or not owner_phb or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, legacy_page, italian_page, _, role = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != "warlock" or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        heading = role != "import" and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf" and ref.get("source_role") == role and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == legacy_page and ref.get("physical_page_end") == legacy_page
        if role in ("owner_PHB2014_original_Spanish_crosscheck", "Spanish_2014_original_PHB_source_checked"):
            heading = heading and ref.get("sha256") == "22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad"
        imported = role == "import" and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("language") == "es" and ref.get("page") == legacy_page
        if heading or imported:
            return {"title": "Manuale del Giocatore", "page": italian_page, "physicalPage": italian_page, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian owner's PHB, original rule pages 72 and 75.
_PHB_FIGHTER_REVIEWED = {
    "ref_f319f3ca29b164f8bc79853278794376": ("critico superiore", "campione", 15, 152, 72, None),
    "ref_e9887408c4179836a3ad361f7300b687": ("magia di guerra migliorata", "cavaliere mistico", 18, 158, 75, "Magia da Guerra Migliorata"),
    "ref_404df238be6d5f2a6a47e746fd4c75d8": ("atleta straordinario", "campione", 7, 152, 72, None),
    "ref_15eef207e40d5d7f8a50880d16675167": ("riprendere fiato", "", 1, 150, 72, "Recuperare Energie"),
    "ref_729e77bcce7e540ab46e927794621b15": ("archetipo marziale", "", 3, 151, 72, None),
    "ref_a273a0c0ff235ce38189c79019a12b0e": ("azione impetuosa", "", 2, 151, 72, None),
    "ref_a87c8a2e71aa9f83ef5db64a858a1526": ("legame con l arma", "cavaliere mistico", 3, 157, 75, "Arma Vincolata"),
    "ref_a94a6774a43fe6533be3bcd5e8f4e499": ("magia di guerra", "cavaliere mistico", 7, 157, 75, "Magia da Guerra"),
    "ref_b38c738c7b2c860393e6ebf7ca0f752a": ("critico migliorato", "campione", 3, 152, 72, None),
    "ref_6590a25d278e3e13edc8115c3cc59356": ("incantesimi del cavaliere mistico", "cavaliere mistico", 3, 156, 75, None),
    "ref_2fe403aec61954a988b8497b6149e551": ("indomito", "", 9, 151, 72, None),
    "ref_352c1c5bc61e37e2b2d367e89e82ab74": ("stile di combattimento aggiuntivo", "campione", 10, 152, 72, None),
    "ref_379d9cc8f6af0279a40b5d824ce4a905": ("colpo soprannaturale", "cavaliere mistico", 10, 157, 75, "Colpo Mistico"),
}


def _phb_reviewed_fighter_source(row, edition, owner_phb):
    expected = _PHB_FIGHTER_REVIEWED.get(row.get("id"))
    if edition != "2014" or not owner_phb or not expected or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, subclass, level, legacy_page, italian_page, _ = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != "guerriero" or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        heading = bool(subclass) and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf" and ref.get("source_role") == "owner_Spanish_original_pdf_checked" and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == legacy_page and ref.get("physical_page_end") == legacy_page
        imported = not subclass and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("language") == "es" and ref.get("page") == legacy_page
        if heading or imported:
            return {"title": "Manuale del Giocatore", "page": italian_page, "physicalPage": italian_page, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


# Italian original remaining PHB Bard, Monk, Ranger and Sorcerer rows.
_PHB_REMAINING_CLASS_REVIEWED = {
    # feature name, parent, subclass, class level, Spanish page, Italian page, alias, role
    "ref_d8400369d3165414a8da6350eb420517": ("archetipo ladresco", "ladro", "", 3, 222, 78, None, "import"),
    "ref_af313319ba3e5ad5a994f2ff5ed5cbc8": ("presenza intimidante", "barbaro", "cammino del berserker", 10, 80, 49, "Presenza Intimidatoria", "import"),
    "ref_f1d6304986d798d6bcb1e255aebcb7a5": ("addestramento eccezionale", "esploratore", "signore delle bestie", 7, 146, 106, "Addestramento Straordinario", "owner_Spanish_original_pdf_checked"),
    "ref_f8a21dabc33f53b6ba3bcdbd804e20c5": ("sterminatore di nemici", "esploratore", "", 20, 143, 105, None, "import"),
    "ref_d831be9cfe3d9103f3b7a1e6d891d0fe": ("piegare la fortuna", "stregone", "magia selvaggia", 6, 170, 111, None, "Spanish_2014_original_PHB_source_checked"),
    "ref_dbae836dc3d6f607a6fdd92d39391337": ("antenato draconico", "stregone", "discendenza draconica", 1, 166, 110, None, "owner_Spanish_original_pdf_checked"),
    "ref_26321308f2a8db2f1b81906b0650888d": ("opportunista", "monaco", "via dell ombra", 17, 199, 93, None, "Spanish_2014_original_PHB_source_checked"),
    "ref_67545b2a894be88fa47438722318dfb4": ("magia da battaglia", "bardo", "collegio del valore", 14, 91, 55, None, "owner_Spanish_original_pdf_page_review"),
    "ref_6b9e25d8c8515aa89584ffc8e17c9c32": ("attacco multiplo", "esploratore", "cacciatore", 11, 144, 106, "Multiattacco", "import"),
    "ref_fd65051d4e363b571183f8933588047d": ("ispirazione in combattimento", "bardo", "collegio del valore", 3, 91, 55, None, "owner_Spanish_original_pdf_page_review"),
    "ref_fd8bbebff80c3b6f1c72881a145462e3": ("tecnica della mano aperta", "monaco", "via della mano aperta", 3, 197, 92, None, "Spanish_2014_original_PHB_source_checked"),
    "ref_ab8ea25ba9caf0cde7238dc617e0f1f6": ("presenza draconica", "stregone", "discendenza draconica", 18, 167, 111, None, "owner_Spanish_original_pdf_checked"),
    "ref_b4c8bc12e5456f832fb7b5d6e66a9108": ("condividere incantesimi", "esploratore", "signore delle bestie", 15, 146, 106, None, "owner_Spanish_original_pdf_checked"),
    "ref_49f414cf6da35d12813d52a13c712d73": ("lancio flessibile", "stregone", "", 2, 164, 109, "Incantesimi Flessibili", "import"),
    "ref_4b07a013876ff9c23c2d81597e8e2bf3": ("compagno del ranger", "esploratore", "signore delle bestie", 3, 145, 106, None, "owner_Spanish_original_pdf_checked"),
    "ref_5d6549e688182b2447c9adac64a49214": ("mantello d ombra", "monaco", "via dell ombra", 11, 199, 93, "Manto di Ombre", "Spanish_2014_original_PHB_source_checked"),
    "ref_5ec3714b09eb5202a1d6099b28b9122b": ("origine stregonesca", "stregone", "", 1, 163, 109, None, "import"),
    "ref_5f498ab2a18f40d6a56340fb3f8bfb85": ("resilienza draconica", "stregone", "discendenza draconica", 1, 166, 110, None, "owner_Spanish_original_pdf_checked"),
    "ref_01758c62d9865b2d93f9c90a57849385": ("nemico prediletto", "esploratore", "", 1, 139, 104, "Nemico Prescelto", "import"),
    "ref_05e9433456c9e8228b6810d01d627067": ("affinita elementale", "stregone", "discendenza draconica", 6, 166, 111, None, "owner_Spanish_original_pdf_checked"),
    "ref_2f2f28c3ed6854cdb26990712ebafbb8": ("metamagia", "stregone", "", 3, 164, 109, None, "import"),
    "ref_8c8c3bde78e1507791596f5a85a833dd": ("percezione primordiale", "esploratore", "", 3, 142, 105, "Consapevolezza Primordiale", "import"),
    "ref_940b76ca5c243e171a3a838001a3ffaf": ("furia bestiale", "esploratore", "signore delle bestie", 11, 146, 106, None, "owner_Spanish_original_pdf_checked"),
    "ref_7f4469be72a086152e3c455940271478": ("attacco extra collegio del valore", "bardo", "collegio del valore", 6, 91, 55, "Attacco Extra", "owner_Spanish_original_pdf_page_review"),
    "ref_d0c221951dbd0aed7c3fc00c88a6676a": ("ali di drago", "stregone", "discendenza draconica", 14, 166, 111, None, "owner_Spanish_original_pdf_checked"),
}


def _phb_remaining_class_source(row, edition, owner_classes):
    expected = _PHB_REMAINING_CLASS_REVIEWED.get(row.get("id"))
    if edition != "2014" or not expected or expected[1] not in owner_classes or row.get("reference_type") != "class_feature" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    name, parent, subclass, level, legacy_page, italian_page, _, role = expected
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != name or normalize_reference_name(str(row.get("parent_class", ""))) != parent or normalize_reference_name(str(row.get("parent_subclass") or "")) != subclass or str(row.get("level") or attrs.get("livello")) != str(level):
        return None
    for ref in row.get("source_refs") or []:
        if not isinstance(ref, dict) or ref.get("source_status") not in (None, "active") or ref.get("ruleset") not in (None, "2014"):
            continue
        heading = role != "import" and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e.pdf" and ref.get("source_role") == role and ref.get("source_text_scope") == "heading_only" and ref.get("physical_page_start") == legacy_page and ref.get("physical_page_end") == legacy_page
        if role == "Spanish_2014_original_PHB_source_checked":
            heading = heading and ref.get("sha256") == "22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad"
        imported = role == "import" and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("language") == "es" and ref.get("page") == legacy_page
        if heading or imported:
            return {"title": "Manuale del Giocatore", "page": italian_page, "physicalPage": italian_page, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    return None


def class_play_catalog(records, edition):
    classes, subclasses, weapons, spells, infusions, replicas, gear, feats, invocations = [], [], [], [], [], [], [], [], []
    feature_inventory, feat_inventory = [], []
    replica_coverage = []
    tool_catalog = {}
    spell_access = {}
    seen = set()
    records = list(records)
    # The Italian SCAG and Xanathar Mastermind are the same archetype. Prefer
    # the current canonical selection and keep each historical feature traceable.
    canonical_master = any(r.get("id") == "ref_fee67c9388a95da7af657b98e450debd" and r.get("reference_type") == "subclass" and normalize_reference_name(r.get("name", "")) == "pianificatore" and _source(r, edition) for r in records)
    phb_warlock = any(r.get("reference_type") == "class" and normalize_reference_name(str(r.get("name", ""))) == "warlock" and _source(r, edition) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in r.get("source_refs") or []) for r in records)
    canonical_thirsting = any(r.get("id") == "ref_daaa1869f80b5b2091f2ad5d9000941e" and r.get("reference_type") == "class_feature" and normalize_reference_name(str(r.get("name", ""))) == "lama assetata" and _source(r, edition) for r in records)
    phb_druid = any(r.get("reference_type") == "class" and normalize_reference_name(str(r.get("name", ""))) == "druido" and _source(r, edition) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in r.get("source_refs") or []) for r in records)
    phb_paladin = any(r.get("reference_type") == "class" and normalize_reference_name(str(r.get("name", ""))) == "paladino" and _source(r, edition) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in r.get("source_refs") or []) for r in records)
    phb_cleric = any(r.get("reference_type") == "class" and normalize_reference_name(str(r.get("name", ""))) == "chierico" and _source(r, edition) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in r.get("source_refs") or []) for r in records)
    phb_wizard = any(r.get("reference_type") == "class" and normalize_reference_name(str(r.get("name", ""))) == "mago" and _source(r, edition) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in r.get("source_refs") or []) for r in records)
    phb_fighter = any(r.get("reference_type") == "class" and normalize_reference_name(str(r.get("name", ""))) == "guerriero" and _source(r, edition) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in r.get("source_refs") or []) for r in records)
    owner_phb_classes = {normalize_reference_name(str(r.get("name", ""))) for r in records if r.get("reference_type") == "class" and _source(r, edition) and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it" and ref.get("ruleset") == "2014" and ref.get("source_status") == "active" for ref in r.get("source_refs") or [])}
    canonical_feats = {r["id"]: r for r in records if r.get("reference_type") == "feat" and isinstance(r.get("id"), str) and r.get("review_status") == "verified" and reference_is_trusted(r)}
    for row in records:
        # Explicit historical Spanish supporting copies must not appear as
        # separate playable talents or missing rules when the canonical record
        # is present. If the canonical row is missing, keep the inventory visible.
        if _historical_feat_support(row, canonical_feats) or _reviewed_phb_feat_alias(row, canonical_feats, edition):
            continue
        name, rid, kind = row.get("name"), row.get("id"), row.get("reference_type")
        if not isinstance(name, str) or not name or not isinstance(rid, str) or len(name) > 160:
            continue
        if rid in seen:
            continue
        seen.add(rid)
        attrs = row.get("attributes") or {}
        druid_original = _phb_reviewed_druid_source(row, edition, phb_druid)
        paladin_original = _phb_reviewed_paladin_source(row, edition, phb_paladin)
        cleric_original = _phb_reviewed_cleric_source(row, edition, phb_cleric)
        wizard_original = _phb_reviewed_wizard_source(row, edition, phb_wizard)
        warlock_original = _phb_reviewed_warlock_source(row, edition, phb_warlock)
        fighter_original = _phb_reviewed_fighter_source(row, edition, phb_fighter)
        remaining_original = _phb_remaining_class_source(row, edition, owner_phb_classes)
        source = druid_original or paladin_original or cleric_original or wizard_original or warlock_original or fighter_original or remaining_original or _tasha_last_source(row, edition) or _tasha_reviewed_warlock_source(row, edition) or _tasha_reviewed_class_source(row, edition) or _source(row, edition)
        # Exact Spanish legacy row has now been independently compared with
        # the owner’s Italian PHB p118. The unchanged identifier remains traceable.
        if phb_warlock and edition == "2014" and rid == "ref_ecea2013fb8650ce93b8d6b913ede517" and kind == "class_feature" and normalize_reference_name(name) == "influenza seducente" and row.get("review_status") == "verified" and reference_is_trusted(row) and row.get("parent_class") == "Warlock":
            source = {"title": "Manuale del Giocatore", "page": 118, "edition": "2014", "verification": "owner_rule_visual_20261231"}
        if edition == "2014" and rid == "ref_3fad7e6a862155acbfdd18951ec4f5ee" and kind == "class_feature" and normalize_reference_name(name) == "patto del talismano" and row.get("parent_class") == "Warlock" and row.get("review_status") == "verified" and reference_is_trusted(row) and any(isinstance(r, dict) and r.get("filename") == "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf" and r.get("page") == 75 for r in row.get("source_refs") or []):
            source = {"title": "Calderone Omnicomprensivo di Tasha", "page": 74, "physicalPage": 75, "edition": "2014", "verification": "owner_rule_visual_20261231"}
        # Exact two legacy headings lack a page in the historical projection.
        # Owner Italian PHB SHA 1d0fd1702bf1104484d95bf992daef5c89331e271c65d0a1d69e4332241c9422,
        # physical/printed p.74 explicitly confirms d10 at Fighter 10 and d12 at 18.
        dice_tier = {
            "ref_65b858a91158664ef13ad9041ef111b6": ("superiorita in combattimento migliorata (d10)", 10),
            "ref_1be904840c8896979878912b0c42fcf1": ("superiorita in combattimento migliorata (d12)", 18),
        }.get(rid)
        if (edition == "2014" and phb_fighter and dice_tier and kind == "class_feature"
                and row.get("review_status") == "verified" and reference_is_trusted(row)
                and normalize_reference_name(name) == normalize_reference_name(dice_tier[0])
                and normalize_reference_name(str(row.get("parent_class", ""))) == "guerriero"
                and normalize_reference_name(str(row.get("parent_subclass", ""))) == "maestro di battaglia"
                and str(row.get("level") or attrs.get("livello")) == str(dice_tier[1])
                and source and source.get("title") == "Manuale del Giocatore"
                and source.get("edition") == "2014" and source.get("page") in (None, 74)):
            source = {"title": "Manuale del Giocatore", "page": 74, "physicalPage": 74,
                      "edition": "2014", "verification": "owner_rule_visual_20270101"}
        if kind in ("class_feature", "feat") and row.get("review_status") == "verified" and reference_is_trusted(row):
            parent = row.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe")
            subclass = row.get("parent_subclass") or attrs.get("sottoclasse_genitore") or attrs.get("sottoclasse")
            level = row.get("level") or attrs.get("livello") or attrs.get("prerequisito_livello_artefice")
            item = {"id": rid, "name": name, "source": source, "parent": parent if isinstance(parent, str) else "", "subclass": subclass if isinstance(subclass, str) else "", "level": int(level) if str(level).isdigit() and 1 <= int(level) <= 20 else None}
            if canonical_master and rid in _SCAG_MASTERMIND and _scag_variant_source(row, edition):
                item.update({"canonicalSubclass": "Pianificatore", "canonicalName": _SCAG_MASTERMIND[rid]})
            if rid in _TASHA_FIGHTER_NAMES and _tasha_reviewed_class_source(row, edition):
                item["canonicalName"] = _TASHA_FIGHTER_NAMES[rid]
            if druid_original and _PHB_DRUID_REVIEWED[rid][5]:
                item["canonicalName"] = _PHB_DRUID_REVIEWED[rid][5]
            if paladin_original and _PHB_PALADIN_REVIEWED[rid][5]:
                item["canonicalName"] = _PHB_PALADIN_REVIEWED[rid][5]
            if cleric_original and _PHB_CLERIC_REVIEWED[rid][5]:
                item["canonicalName"] = _PHB_CLERIC_REVIEWED[rid][5]
            if wizard_original and _PHB_WIZARD_REVIEWED[rid][5]:
                item["canonicalName"] = _PHB_WIZARD_REVIEWED[rid][5]
            if warlock_original and _PHB_WARLOCK_REVIEWED[rid][5]:
                item["canonicalName"] = _PHB_WARLOCK_REVIEWED[rid][5]
            if fighter_original and _PHB_FIGHTER_REVIEWED[rid][5]:
                item["canonicalName"] = _PHB_FIGHTER_REVIEWED[rid][5]
            if remaining_original and _PHB_REMAINING_CLASS_REVIEWED[rid][6]:
                item["canonicalName"] = _PHB_REMAINING_CLASS_REVIEWED[rid][6]
            (feature_inventory if kind == "class_feature" else feat_inventory).append(item)
        if not source:
            continue
        for access in _spell_access(row, source):
            key = tuple(normalize_reference_name(access.get(k, "")) for k in ("parent", "subclass", "name", "terrain", "patronKind")) + (access["classLevel"], access["spellLevel"], access["mode"])
            if key not in spell_access or access['tableKind'] == 'reviewedFeature':
                spell_access[key] = access
        if kind in ("class", "subclass"):
            progression = _progression(attrs)
            parent = row.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe")
            item = {"id": rid, "name": name, "source": source, "progression": progression}
            if kind == "class":
                classes.append(item)
            elif isinstance(parent, str):
                if canonical_master and rid == _SCAG_MASTER_ID and _scag_variant_source(row, edition):
                    continue
                if rid == "ref_9e247ce16bdc14225dbad624f24ad021" and _last_supplement_source(row, edition):
                    item["variant"] = "dmg_oathbreaker_dm"
                if rid == "ref_ada93c2990d62e14d719070ec0ac99ad" and _last_supplement_source(row, edition):
                    item["variant"] = "scag_battlerager_dwarf"
                if rid == _SCAG_BLADE_ID and _scag_variant_source(row, edition):
                    item["variant"] = "scag_2015_original"
                subclasses.append({**item, "parent": parent})
        elif kind == "class_feature" and edition == "2014" and normalize_reference_name(name) in INVOCATION_RULES:
            if rid == "ref_7d2157c21b455e0195caa98528df9e4a" and warlock_original and canonical_thirsting:
                continue
            invocation_name = _PHB_WARLOCK_REVIEWED[rid][5] if warlock_original and _PHB_WARLOCK_REVIEWED[rid][5] else name
            invocations.append({"id": rid, "name": invocation_name, "key": INVOCATION_RULES[normalize_reference_name(name)], "source": source})
        elif kind == "feat" and edition == "2014" and normalize_reference_name(name) in ADVANCE_FEAT_NAMES:
            if normalize_reference_name(name) == "magia degli svirfneblin" and not _reviewed_svirfneblin_feat_source(row, edition):
                continue
            feats.append({"id": rid, "name": name, "source": source})
        elif kind == "tool" and edition == "2014":
            key = normalize_reference_name(name)
            canonical = TOOL_ALIASES.get(key, key)
            if canonical not in tool_catalog or key == canonical:
                tool_catalog[canonical] = {"id": rid, "name": name, "key": canonical, "kind": "artisan" if canonical in ARTISAN_TOOL_NAMES else "other", "source": source}
        elif kind == "spell":
            # Use only the independently indexed PHB source, not Spanish or
            # derived extraction copies of a spell. No card is created.
            if normalize_reference_name(name) not in PLAY_SPELL_NAMES or not any(
                ref.get("logical_source_id") == "phb_2014_it" and ref.get("source_status") == "active"
                for ref in row.get("source_refs") or [] if isinstance(ref, dict)
            ):
                continue
            fields = {k: attrs.get(k) for k in ("livello", "durata", "tempo_lancio", "concentrazione", "scuola", "gittata", "danno", "tiro_salvezza", "bersagli_massimi", "bersagli_solo_creature", "bersagli_aumento_slot", "rituale", "infligge_danno", "tipi_danno", "richiede_tiro_salvezza", "attacco_incantesimo")}
            if fields["livello"] is None or not fields["durata"] or not fields["tempo_lancio"]:
                continue
            raw_level = str(fields["livello"])
            if edition == "2014" and raw_level.isdigit():
                fields.update(phb_spell_mechanics(normalize_reference_name(name), int(raw_level)))
                profile = _verified_cast_components(attrs.get("componenti"))
                if profile is not None and any(ref.get("logical_source_id") == "phb_2014_it" and ref.get("source_status") == "active" and ref.get("source_text_scope") != "heading_only" for ref in row.get("source_refs") or [] if isinstance(ref, dict)):
                    fields["casting_components_verified"] = profile
            spells.append({"id": "demo:" + rid, "type": "spell", "name": name, "attributes": fields, "source": source})
        elif _infusion_record(row):
            key = normalize_reference_name(name).replace("’", "'")
            rule = INFUSION_RULES.get(key)
            raw = attrs.get("prerequisito_livello_artefice") or attrs.get("livello") or row.get("level")
            if rule and str(raw).isdigit() and 2 <= int(raw) <= 20:
                infusions.append({"id": rid, "name": name, "key": key, "level": int(raw), "target": rule[0], "attune": rule[1], "source": source})
        elif _replica_table(row):
            reviewed = _reviewed_tasha_replica_table(row, edition)
            if reviewed:
                projected, coverage = reviewed
                replicas.extend(projected)
                replica_coverage.append(coverage)
                continue
            level = re.search(r"\b(2|6|10|14)\s*°", name)
            raw = str(row.get("full_text") or "")
            raw = re.sub(r"^\s*Oggetto Magico\s*\|\s*Sintonia\s*(?:---\s*\|\s*---)?", "", raw, flags=re.I)
            entries = re.findall(r"\s*([^|]+?)\s*\|\s*(S[ìi]|No)(?=\s|$)", raw, re.I)
            count = attrs.get("numero_oggetti_tabella") or attrs.get("numero_voci")
            if level and isinstance(count, int) and len(entries) == count:
                replicas.extend({"id": rid + ":" + str(i), "name": item.strip(), "level": int(level[1]), "attune": attune.casefold() != "no", "source": source} for i, (item, attune) in enumerate(entries))
        elif kind == "magic_item":
            common = _common_replica(row, source, edition)
            if common:
                replicas.append(common)
        elif kind in ("armor", "shield"):
            category = normalize_reference_name(str(attrs.get("categoria_armatura") or attrs.get("categoria") or ""))
            gear.append({"id": rid, "name": name, "kind": kind, "source": source, "armorCategory": "heavy" if "pesant" in category else "medium" if "medi" in category else "light" if "legger" in category else None})
        elif kind == "weapon":
            category = attrs.get("categoria_arma")
            props = attrs.get("proprieta")
            double_blade = rid == "ref_a38b57b4a0d25dcbba26ff8c1dc16e2c" and normalize_reference_name(name) == "scimitarra a due lame" and edition == "2014" and (attrs.get("eberron2019_double_blade_original_visual_20261028") if isinstance(attrs.get("eberron2019_double_blade_original_visual_20261028"), dict) else {}).get("damage_main") == "2d4 tagliente"
            if double_blade:
                category, props = "guerra_mischia", "due mani, speciale"
            if category not in ("semplice_mischia", "semplice_distanza", "guerra_mischia", "guerra_distanza") or not isinstance(props, str):
                continue
            # Imported table uses an explicit dash for no properties.
            norm = normalize_reference_name(props)
            words = set(norm.split())
            firearm = bool(_reviewed_game_firearm_source(row, edition)) and category == "guerra_distanza" and "ricarica" in words
            weapons.append({
                "id": rid, "name": name, "source": source, "category": category,
                "finesse": "accurata" in words, "thrown": "lancio" in words,
                "light": "leggera" in words or "leggero" in words, "heavy": "pesante" in words, "twoHanded": "due mani" in norm, "ammunition": "munizioni" in words,
                "properties": props,
                **({"doubleBlade": True, "bonusDamageDice": "1d4"} if double_blade else {}),
                **({"firearm": True, "loading": True} if firearm else {}),
                "damageDice": attrs.get("danno") if isinstance(attrs.get("danno"), str) and re.fullmatch(r"(?:[1-9][0-9]?d[1-9][0-9]?|[0-9])", attrs["danno"]) else None,
                "damageType": "perforante" if firearm else attrs.get("tipo_danno") if isinstance(attrs.get("tipo_danno"), str) else None,
            })
    # The owner's Italian Tasha scan, printed p.43 / physical p.44
    # (SHA-256 3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e)
    # explicitly contains Valutazione Tattica. Recover only the missing
    # rule identity when all six companion maneuvers are already verified
    # in the same original catalog. Never fabricate a stored reference/card.
    if edition == "2014":
        tasha_maneuvers = {
            "ref_547eee2bced95f538acd2e8a1411cfd0": "imboscata",
            "ref_59812715028255cab323d5b78015b9e0": "scambio",
            "ref_1041479655b053aca7c7227194fd16d7": "preparazione",
            "ref_78d08557ed1b57f4af45c5c4018dd941": "lancio rapido",
            "ref_7ba271f5cfac5556b68680da460974b1": "colpo afferrante",
            "ref_c7768b9b6a945a01bb2ae21d6dab95a5": "presenza imponente",
        }
        def tasha_maneuver_source(item):
            source = item.get("source") or {}
            return (source.get("edition") == "2014"
                    and normalize_reference_name(str(source.get("title", ""))) == "calderone omnicomprensivo di tasha"
                    and source.get("page") == 43
                    and normalize_reference_name(item["parent"]) == "guerriero"
                    and normalize_reference_name(item["subclass"]) == "maestro di battaglia")
        verified_maneuvers = {r["id"]: normalize_reference_name(r["name"]) for r in feature_inventory if tasha_maneuver_source(r)}
        existing_tactical = any(tasha_maneuver_source(r) and normalize_reference_name(r["name"]) == "valutazione tattica" for r in feature_inventory)
        if not existing_tactical and all(verified_maneuvers.get(rid) == name for rid, name in tasha_maneuvers.items()):
            feature_inventory.append({
                "id": "manual-rule:tce_2020_it:tactical-assessment", "name": "Valutazione Tattica",
                "parent": "Guerriero", "subclass": "Maestro di Battaglia", "level": 3, "referenceOnly": True,
                "source": {"title": "Calderone Omnicomprensivo di Tasha", "page": 43, "physicalPage": 44,
                           "edition": "2014", "verification": "owner_rule_visual_20270101"},
            })
    if edition == "2014" and phb_warlock:
        existing_invocations = {r["key"] for r in invocations}
        for page, options in _PHB_INVOCATION_INDEX.items():
            for key, name in options.items():
                if key not in existing_invocations:
                    invocations.append({"id": "manual-rule:phb_2014_it:" + key, "name": name, "key": key, "referenceOnly": True, "source": {"title": "Manuale del Giocatore", "page": page, "edition": "2014", "verification": "owner_rule_visual_20261231"}})
    # Prefer the dedicated, reviewed feature table for a tier over older
    # subclass summaries (which can contain OCR aliases or wrong spell names).
    def tier_key(r):
        return tuple(normalize_reference_name(r.get(k, "")) for k in ("parent", "subclass", "terrain")) + (r["classLevel"], r["mode"])

    reviewed_tiers = {tier_key(r) for r in spell_access.values() if r["tableKind"] == "reviewedFeature"}
    access_rows = [r for r in spell_access.values() if r["tableKind"] == "reviewedFeature" or tier_key(r) not in reviewed_tiers]
    # Prefer the source-verified list entry when the same normalized name
    # is also imported as a common item. Preserve exact tier and provenance.
    unique_replicas = {}
    for r in sorted(replicas, key=lambda x: (x.get("kind") != "verifiedTable", x["level"], x["id"])):
        unique_replicas.setdefault(normalize_reference_name(r["name"]), r)
    return {"edition": edition, "classes": classes, "subclasses": subclasses, "feats": feats, "invocations": invocations,
            "weapons": sorted(weapons, key=lambda w: w["name"].casefold()), "spells": spells,
            "tools": sorted(tool_catalog.values(), key=lambda row: row["key"]),
            "featureInventory": feature_inventory, "featInventory": feat_inventory, "spellAccess": access_rows,
            "infusions": sorted(infusions, key=lambda r: (r["level"], r["name"])), "replicas": sorted(unique_replicas.values(), key=lambda r: (r["level"], r["name"])),
            "replicaTableCoverage": sorted(replica_coverage, key=lambda r: r["level"]), "gear": gear}


def _verified_cast_components(value):
    """Project only component facts, not private spell wording."""
    if not isinstance(value, str):
        return None
    match = re.fullmatch(r"\s*([VSM](?:\s*,\s*[VSM])*)\s*(?:\((.*)\))?\s*", value, re.I | re.S)
    if not match:
        return None
    flags = [part.strip().upper() for part in match.group(1).split(",")]
    if len(set(flags)) != len(flags):
        return None
    material = "M" in flags
    details = (match.group(2) or "").strip().lower()
    if details and not material:
        return None
    # Archdruid ignores only components with neither a price nor consumption.
    # An M without details does not establish that exemption.
    exempt = None if material and not details else not bool(
        re.search(r"\b(?:mo|ma|mr|mp|me|gp|sp|cp|pp|ep|valore|costo|worth|cost|gold|monete)\b|consum|distrutt|destroy", details, re.I)
    )
    # Psionic Sorcery ignores material cost but still needs genuinely consumed
    # components. Keep the two facts distinct; a bare "M" is not evidence.
    consumed = bool(re.search(r"consum|distrutt|destroy", details, re.I)) if material and details else None
    if consumed and re.search(r"(?:non|not)\s+(?:viene\s+|vengono\s+|è\s+|sono\s+|is\s+|are\s+)?(?:consum|distrutt|destroy)", details, re.I):
        consumed = False
    return {"verbal": "V" in flags, "somatic": "S" in flags, "material": material, "materialExempt": exempt,
            **({"materialConsumed": consumed} if material and consumed is not None else {})}


# Three owner legacy spell records compared directly to the Italian player's
# handbook, pp.216, 288–289. Keep their reference IDs; canonicalize the one
# historical alias and return only the rechecked structured mechanics.
_PHB_DOMAIN_SPELL_RECHECK = {
    "ref_694bc3839e3d55068b82fc78c8bdd0df": ("aura di vitalita", "Aura di Vitalità", 3, 216, 516, "Invocazione", "Incantatore (raggio di 9 metri)", "Concentrazione, fino a 1 minuto", "Sì", None),
    "ref_c2c1494f4b495c7996475fda7380ef9d": ("vedere invisibilita", "Vedere Invisibilità", 2, 288, 871, "Divinazione", "Incantatore", "1 ora", "No", None),
    "ref_c655921388965ac896554c3446611cdc": ("zona della verita", "Zona di Verità", 2, 289, 879, "Ammaliamento", "18 metri", "10 minuti", "No", "Carisma"),
}


def _reviewed_phb_domain_spell(row, edition):
    entry = _PHB_DOMAIN_SPELL_RECHECK.get(row.get("id"))
    if edition != "2014" or not entry or row.get("reference_type") != "spell" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return None
    old, name, level, page, legacy_page, school, distance, duration, concentration, save = entry
    attrs = row.get("attributes") or {}
    if normalize_reference_name(str(row.get("name", ""))) != old or str(attrs.get("livello")) != str(level) or not any(isinstance(ref, dict) and ref.get("filename") == "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf" and ref.get("page") == legacy_page and ref.get("source_status") not in ("archived", "retired") for ref in row.get("source_refs") or []):
        return None
    return ({"title": "Manuale del Giocatore", "page": page, "edition": "2014", "verification": "owner_rule_visual_20261231"}, name,
            {"livello": level, "scuola": school, "gittata": distance, "durata": duration, "tempo_lancio": "1 azione", "concentrazione": concentration, "rituale": False, "tiro_salvezza": save})


REMAINING_MAGIC_SPELLS = (("Prestidigitazione", 0),)

STRIXHAVEN_FEAT_SPELLS = tuple((name, 0) for name in ("Luce", "Fiamma Sacra", "Taumaturgia", "Dardo Di Fuoco", "Prestidigitazione", "Raggio Di Gelo", "Artificio Druidico", "Guida", "Mano Magica", "Beffa Crudele", "Tocco Gelido", "Salvare I Morenti")) + (("Trova Famiglio", 1),)

DRAGONLANCE_FIXED_SPELLS = (("Sussurri Dissonanti", 1), ("Vita Falsata", 1), ("Sortilegio", 1), ("Raggio Di Infermità", 1), ("Spruzzo Colorato", 1), ("Camuffare Se Stesso", 1), ("Caduta Morbida", 1), ("Passo Veloce", 1), ("Comprensione Dei Linguaggi", 1), ("Individuazione Del Bene E Del Male", 1), ("Protezione Dal Bene E Dal Male", 1), ("Scudo", 1), ("Presagio", 2))

def dragonlance_feat_spell_cards(records, edition):
    records = list(records)
    allowed = [{"name": name, "spellLevel": tier} for name, tier in DRAGONLANCE_FIXED_SPELLS]
    schools = {"ammaliamento", "necromanzia", "illusione", "trasmutazione", "abiurazione", "divinazione", "enchantment", "necromancy", "illusion", "transmutation", "abjuration", "divination"}
    for row in records:
        attrs = row.get("attributes") or {}
        if row.get("reference_type") == "spell" and str(attrs.get("livello")).strip() in ("2", "2°", "2° livello") and normalize_reference_name(str(attrs.get("scuola") or "")) in schools and row.get("name"):
            allowed.append({"name": row["name"], "spellLevel": 2})
    return subclass_spell_cards(records, allowed, edition)


PLANAR_FEAT_SPELLS = (("Illusione Minore", 0), ("Tocco Gelido", 0), ("Fiamma Sacra", 0), ("Guida", 0), ("Mano Magica", 0), ("Passo Velato", 2), ("Linguaggi", 3))

RUNE_CARVER_SPELLS = (
    "Comprensione Dei Linguaggi", "Parlare Con Gli Animali", "Bacche Benefiche",
    "Globo Cromatico", "Mani Brucianti", "Armatura Di Agathys", "Intralciare",
    "Infliggi Ferite", "Nube Di Nebbia", "Camuffare Se Stesso", "Santuario",
    "Comando", "Onda Tonante", "Passo Veloce",
)


# Owner original Italian XGtE PDF, SHA-256 2d692fad6bbb7d156ad5c33d82eeaef9495ce021417f1d15ba8f00e281a9914d.
# Physical pages 148–150: druid, wizard, ranger, sorcerer; p.151: spell.
# Keep the derived Ranger extract as membership support, never mechanics.
def _reviewed_absorb_elements(row, edition):
    attrs = row.get("attributes") or {}
    if edition != "2014" or row.get("reference_type") != "spell" or row.get("review_status") != "verified" or not reference_is_trusted(row):
        return False
    if (normalize_reference_name(str(row.get("name", ""))) != "assorbire elementi" or str(attrs.get("livello")) != "1"
            or normalize_reference_name(str(attrs.get("scuola", ""))) != "abiurazione"
            or normalize_reference_name(str(attrs.get("gittata", ""))) != "incantatore"
            or normalize_reference_name(str(attrs.get("durata", ""))) != "1 round"
            or not normalize_reference_name(str(attrs.get("tempo_lancio", ""))).startswith("1 reazione")
            or normalize_reference_name(str(attrs.get("componenti", ""))) != "s"):
        return False
    return any(isinstance(ref, dict) and ref.get("logical_source_id") == "xgte_2017_it"
               and ref.get("ruleset") == "2014" and ref.get("source_status") == "active"
               and ref.get("source_role") == "authority" and ref.get("authority_class") == "licensed_translation"
               and ref.get("page") == 151 and ref.get("source_text_scope") not in ("heading_only", "headings_only", "section_headings_only")
               for ref in row.get("source_refs") or [])


def subclass_spell_cards(records, access, edition):
    """Read-only spell mechanics for granted subclass spells.

    Never create a collection card, spend credits or copy spell prose.
    A verified access tier alone does not establish a spell card's level.
    """
    if edition != "2014":
        return []
    allowed = {(normalize_reference_name(r["name"]), r["spellLevel"]) for r in access}
    fields = ("livello", "durata", "tempo_lancio", "concentrazione", "scuola", "gittata", "danno", "tiro_salvezza",
              "bersagli_massimi", "bersagli_solo_creature", "bersagli_aumento_slot", "classi", "rituale",
              "infligge_danno", "tipi_danno", "richiede_tiro_salvezza", "attacco_incantesimo")
    selected = {}
    conflicts = set()
    ritual_conflicts = set()
    component_conflicts = set()
    for row in records:
        source = _source(row, edition)
        reviewed = _reviewed_phb_domain_spell(row, edition) if not source else None
        if reviewed:
            source = reviewed[0]
        if not source or row.get("reference_type") != "spell" or not isinstance(row.get("id"), str):
            continue
        name = reviewed[1] if reviewed else row.get("name")
        attrs = {**(row.get("attributes") or {}), **(reviewed[2] if reviewed else {})}
        level = str(attrs.get("livello", ""))
        if not isinstance(name, str) or not level.isdigit():
            continue
        level = int(level)
        key = (normalize_reference_name(name), level)
        if key not in allowed or not all(isinstance(attrs.get(k), str) and attrs[k].strip() for k in ("durata", "tempo_lancio")):
            continue
        data = {k: attrs.get(k) for k in fields}
        data["livello"] = level
        ritual = attrs.get("rituale")
        data["rituale"] = True if ritual is True or isinstance(ritual, str) and normalize_reference_name(ritual) in ("si", "true", "yes") else False if ritual is False or isinstance(ritual, str) and normalize_reference_name(ritual) in ("no", "false") else None
        # The canonical source outranks derived or crosscheck records.
        # Equally authoritative conflicting rules still fail closed.
        refs = [r for r in row.get("source_refs") or [] if isinstance(r, dict)]
        primary = any(r.get("logical_source_id") == "phb_2014_it" and r.get("source_status") == "active" for r in refs)
        authority = any(r.get("ruleset") == "2014" and r.get("source_status") == "active"
                        and r.get("source_role") == "authority" and r.get("authority_class") == "licensed_translation"
                        for r in refs)
        rank = 2 if primary else 1 if authority or reviewed else 0
        if primary or reviewed:
            data.update(phb_spell_mechanics(key[0], level))
            if key in {("guida", 0), ("resistenza", 0)}:  # PHB 2014 pp.240, 270
                data.update({"bersagli_massimi": 1, "bersagli_solo_creature": True, "bersagli_aumento_slot": False})
            if key == ("passo veloce", 1):  # PHB 2014 p.260: one creature, +1 per upcast level
                data.update({"bersagli_massimi": 1, "bersagli_solo_creature": True, "bersagli_aumento_slot": True})
        if _reviewed_absorb_elements(row, edition):
            rank = 3
            # The incoming damage and the later melee rider are separate events.
            # Never model this reaction as an immediate outgoing damage spell.
            data.update({"tempo_lancio": "1 reazione", "durata": "1 round", "concentrazione": False,
                         "scuola": "Abiurazione", "gittata": "Incantatore", "rituale": False,
                         "infligge_danno": False, "absorb_elements_verified": {"types": ["acido", "freddo", "fulmine", "fuoco", "tuono"],
                         "sides": 6, "up": 1, "resistance": "next-turn", "rider": "first-melee-hit-next-turn"}})
        tasha_spell = _reviewed_tasha_origin_spell_source(row, edition)
        if tasha_spell and key == ("scheggia della mente", 0):
            data.update({"danno_dadi_verificati": {"count": 1, "sides": 6, "up": 0, "fixed": 0, "mode": "save", "saveSuccess": "none"},
                         "tipi_danno": ["psichico"], "richiede_tiro_salvezza": True, "tiro_salvezza": "Intelligenza", "infligge_danno": True})
        # Reviewed active 2014 source, not a heading-only association; or the
        # exact source-checked spell from the local review above.
        if reviewed or tasha_spell or any(isinstance(r, dict) and r.get("ruleset") == "2014" and r.get("source_status") == "active"
               and r.get("source_text_scope") != "heading_only" for r in row.get("source_refs") or []):
            profile = _verified_cast_components(attrs.get("componenti"))
            if profile is not None:
                data["casting_components_verified"] = profile
        card = {"id": "reference:" + row["id"], "reference_ids": [row["id"]], "name": name, "type": "spell",
                "attributes": data, "source": source, "referenceOnly": True}
        old = selected.get(key)
        if old is None or rank > old[0]:
            selected[key] = (rank, card)
            conflicts.discard(key)
            ritual_conflicts.discard(key)
            component_conflicts.discard(key)
        elif rank == old[0]:
            # Do not silently pick between inconsistent reviewed mechanics.
            # Ignore absent ritual metadata; conflicting explicit values are not trusted.
            previous_ritual = old[1]["attributes"]["rituale"]
            if previous_ritual is not None and data["rituale"] is not None and previous_ritual != data["rituale"]:
                ritual_conflicts.add(key)
            elif previous_ritual is None and data["rituale"] is not None and key not in ritual_conflicts:
                old[1]["attributes"]["rituale"] = data["rituale"]
            if key in ritual_conflicts:
                old[1]["attributes"]["rituale"] = None
            previous_components = old[1]["attributes"].get("casting_components_verified")
            new_components = data.get("casting_components_verified")
            if previous_components is not None and new_components is not None and previous_components != new_components:
                component_conflicts.add(key)
            elif previous_components is None and new_components is not None and key not in component_conflicts:
                old[1]["attributes"]["casting_components_verified"] = new_components
            if key in component_conflicts:
                old[1]["attributes"].pop("casting_components_verified", None)
            core = ("durata", "tempo_lancio", "concentrazione")
            if any(normalize_reference_name(str(data.get(k) or "")) != normalize_reference_name(str(old[1]["attributes"].get(k) or "")) for k in core):
                conflicts.add(key)
    return [card for key, (_, card) in selected.items() if key not in conflicts]


# Owner Italian Tasha, physical page 13 / printed page 12, visually
# checked against the exact source SHA. The old positive excerpts omitted
# 13 spell identities; the complete printed list has 95 (23/18/21/15/11/7).
# "Lama Roboante" is the source-list spelling of the independently verified
# canonical spell Lama Rombante. Preserve the actual owner's spell identity.
ARTIFICER_SPELL_TIERS = {
    0: ["creare falo","dardo di fuoco","fiotto acido","frusta di spine","guida","lama rombante","lama verdefiamma","lenza elettrizzante","luce","luci danzanti","mano magica","messaggio","morsa del gelo","pietra magica","prestidigitazione","raggio di gelo","resistenza","riparare","rombo di tuono","salvare i morenti","spruzzo velenoso","stretta folgorante","turbine di spade"],
    1: ["allarme","assorbire elementi","caduta morbida","camuffare se stesso","catapulta","cura ferite","identificare","individuazione del magico","luminescenza","miscela caustica di tasha","passo veloce","purificare cibo e bevande","ritirata rapida","saltare","santuario","trabocchetto","unto","vita falsata"],
    2: ["aiuto","alterare se stesso","arma magica","bocca magica","caratteristica potenziata","fiamma perenne","ingrandire ridurre","invisibilita","levitazione","movimenti del ragno","pirotecnica","protezione dai veleni","ragnatela","riscaldare il metallo","ristorare inferiore","scritta celeste","scurovisione","serratura arcana","sfocatura","trucco della corda","vedere invisibilita"],
    3: ["arma elementale","camminare sull acqua","creare cibo e acqua","dissolvi magie","fortezza della mente","frecce infuocate","glifo di interdizione","intermittenza","protezione dall energia","respirare sott acqua","rinascita","servitore minuscolo","sonnellino","velocita","volare"],
    4: ["anatema elementale","evoca costrutto","fabbricare","liberta di movimento","occhio arcano","pelle di pietra","santuario privato di mordenkainen","scolpire pietra","scrigno segreto di leomund","segugio fedele di mordenkainen","sfera elastica di otiluke"],
    5: ["abilita potenziata","animare oggetti","creazione","mano di bigby","muro di pietra","ristorare superiore","trasmutare roccia"],
}
ARTIFICER_TIER_NAMES = {"trucchetti livello 0": 0, **{f"{n} livello": n for n in range(1, 6)}}
_ARTIFICER_LIST_PAGE_SHA = "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
_ARTIFICER_NEWLY_VERIFIED = {
    0: {"lama rombante", "lama verdefiamma", "lenza elettrizzante", "turbine di spade"},
    1: {"miscela caustica di tasha"},
    3: {"fortezza della mente", "respirare sott acqua", "rinascita", "servitore minuscolo", "sonnellino", "velocita", "volare"},
    4: {"evoca costrutto"},
}


def _artificer_spell_tiers(records, *, exact_page=False):
    tiers = set()
    for row in records:
        attrs = row.get("attributes") or {}
        if row.get("reference_type") != "other" or row.get("review_status") != "verified" or not reference_is_trusted(row) or attrs.get("classe") != "Artefice" or attrs.get("tipo_contenuto") != "spell_list":
            continue
        if not any(
            isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it"
            and ref.get("source_role") == "original_pdf_visual_section_verified" and ref.get("physical_page_start") == 13
            and ref.get("source_status") not in ("archived", "retired")
            and (not exact_page or ref.get("physical_sha256") == _ARTIFICER_LIST_PAGE_SHA and ref.get("physical_page_end") == 13)
            for ref in row.get("source_refs") or []
        ):
            continue
        tier = ARTIFICER_TIER_NAMES.get(normalize_reference_name(row.get("name", "")))
        if tier is not None:
            tiers.add(tier)
    return tiers


# Owner-provided Italian Tasha original PDF, SHA-256 verified against the
# imported source_refs. These are only spell names/levels from the five
# visually verified pages; no spell prose or new spell records. Gate each
# fallback on its exact private source row, class, level, physical page and
# hash. The existing base_spell_access still requires an owner-verified
# actual spell at precisely that name and level; optional lists do not alter
# base membership and must be enabled in the character's campaign.
# List labels Lama Roboante / Abito Ultraterreno map only to the independently
# verified owner spell identities Lama Rombante / Abito Ultratterreno di Tasha.
_REVIEWED_TASHA_OPTIONAL_LISTS = {
    "ref_da74ddabf2914a6e9091e69e33c4c3dd": ("incantesimi del bardo aggiuntivi", "bardo", "bard", 1, 28, 28, {
        1: ("Comando", "Spruzzo Colorato"),
        2: ("Aiuto", "Immagine Speculare", "Ingrandire/Ridurre"),
        3: ("Fortezza della Mente", "Lentezza", "Parola Guaritrice di Massa"),
        4: ("Allucinazione Mortale",), 5: ("Legame Telepatico di Rary",), 6: ("Banchetto degli Eroi",),
        7: ("Sogno del Velo Celeste", "Spruzzo Prismatico"), 8: ("Antipatia/Simpatia",), 9: ("Muro Prismatico",),
    }),
    "ref_8e677d158e1a5c2984953c3d712169c0": ("incantesimi del mago aggiuntivi", "mago", "wizard", 1, 53, 53, {
        0: ("Lama Rombante", "Lama Verdefiamma", "Lenza Elettrizzante", "Scheggia della Mente", "Turbine di Spade"),
        1: ("Miscela Caustica di Tasha",),
        2: ("Caratteristica Potenziata", "Presagio", "Scudiscio Mentale di Tasha"),
        3: ("Evoca Bestia d'Ombra", "Evoca Folletto", "Evoca Non Morto", "Fortezza della Mente", "Parlare con i Morti", "Sudario Spirituale"),
        4: ("Divinazione", "Evoca Aberrazione", "Evoca Costrutto", "Evoca Elementale"),
        6: ("Abito Ultratterreno di Tasha", "Evoca Immondo"), 7: ("Sogno del Velo Celeste",), 9: ("Lama del Disastro",),
    }),
    "ref_33b10a9ae59a4f5facc6da6e291dbd92": ("incantesimi del ranger aggiuntivi", "esploratore", "ranger", 2, 65, 65, {
        1: ("Intralciare", "Punizione Incandescente"),
        2: ("Aiuto", "Arma Magica", "Caratteristica Potenziata", "Evocare Bestia", "Folata di Vento"),
        3: ("Arma Elementale", "Evoca Folletto", "Fondersi nella Pietra", "Rinascita"),
        4: ("Dominare Bestie", "Evoca Elementale"), 5: ("Ristorare Superiore",),
    }),
    "ref_1ecf9549dc3a447f9acc1d20bec5ece2": ("incantesimi dello stregone aggiuntivi", "stregone", "sorcerer", 1, 70, 71, {
        0: ("Lama Rombante", "Lama Verdefiamma", "Lenza Elettrizzante", "Scheggia della Mente", "Turbine di Spade"),
        1: ("Miscela Caustica di Tasha", "Unto"), 2: ("Arma Magica", "Lama Infuocata", "Scudiscio Mentale di Tasha", "Sfera Infuocata"),
        3: ("Fortezza della Mente", "Tocco del Vampiro"), 4: ("Scudo di Fuoco",), 5: ("Mano di Bigby",),
        6: ("Abito Ultratterreno di Tasha", "Carne in Pietra", "Sfera Congelante di Otiluke"),
        7: ("Sogno del Velo Celeste",), 8: ("Semipiano",), 9: ("Lama del Disastro",),
    }),
    "ref_fce690ed94305e41bc1bc81886d6394b": ("incantesimi del warlock aggiuntivi", "warlock", "warlock", 1, 75, 75, {
        0: ("Lama Rombante", "Lama Verdefiamma", "Lenza Elettrizzante", "Scheggia della Mente", "Turbine di Spade"),
        3: ("Evoca Bestia d'Ombra", "Evoca Folletto", "Evoca Non Morto", "Fortezza della Mente", "Sudario Spirituale"),
        4: ("Evoca Aberrazione",), 5: ("Cerchio di Teletrasporto", "Fuorviare", "Legame Planare"),
        6: ("Abito Ultratterreno di Tasha", "Evoca Immondo"), 7: ("Sogno del Velo Celeste",),
        9: ("Fatale", "Lama del Disastro", "Portale"),
    }),
}


# Reviewed missing printed tables in the identical owner PDF, physical pp.
# 31, 36 and 61. The other five exact verified table records establish that
# this particular manual is available to this owner. An active PHB class
# anchor is required for each projected class, never create a database row.
_TASHA_OWNER_PAGE_LISTS = {
    "cleric": ("Incantesimi del Chierico Aggiuntivi", 1, 31, 31, {
        3: ("Aura di Vitalità", "Sudario Spirituale"),
        4: ("Aura di Purezza", "Aura di Vita"), 5: ("Evoca Celestiale",),
        6: ("Bagliore Solare",), 8: ("Esplosione Solare",), 9: ("Parola del Potere Guarire",),
    }),
    "druid": ("Incantesimi del Druido Aggiuntivi", 1, 36, 36, {
        1: ("Protezione dal Bene e dal Male",),
        2: ("Evocare Bestia", "Fiamma Perenne", "Ingrandire/Ridurre", "Presagio"),
        3: ("Arma Elementale", "Aura di Vitalità", "Evoca Folletto", "Rinascita"),
        4: ("Divinazione", "Evoca Elementale", "Scudo di Fuoco"),
        5: ("Cono di Freddo",), 6: ("Carne in Pietra",), 7: ("Simbolo",), 8: ("Nube Incendiaria",),
    }),
    "paladin": ("Incantesimi del Paladino Aggiuntivi", 2, 61, 61, {
        2: ("Preghiera di Guarigione", "Riposo Inviolato", "Vincolo di Interdizione"),
        3: ("Sudario Spirituale",), 5: ("Evoca Celestiale",),
    }),
}
_PHB_LIST_CLASSES = {"bardo": "bard", "chierico": "cleric", "druido": "druid", "mago": "wizard",
                     "paladino": "paladin", "esploratore": "ranger", "ranger": "ranger",
                     "stregone": "sorcerer", "warlock": "warlock"}


def _phb_class_list_ids(records, edition):
    if edition != "2014":
        return set()
    return {
        _PHB_LIST_CLASSES[normalize_reference_name(str(row.get("name") or ""))]
        for row in records
        if row.get("reference_type") == "class"
        and normalize_reference_name(str(row.get("name") or "")) in _PHB_LIST_CLASSES
        and _source(row, edition)
        and any(isinstance(ref, dict) and ref.get("logical_source_id") == "phb_2014_it"
                and ref.get("ruleset") == "2014" and ref.get("source_status") == "active"
                and ref.get("source_text_scope") != "heading_only" for ref in row.get("source_refs") or [])
    }


def _phb_verified_class_spell_membership(class_records, edition):
    result = {}
    for cls in _phb_class_list_ids(class_records, edition):
        for tier, names in PHB_CLASS_SPELL_LISTS[cls].items():
            for name in names:
                result.setdefault((normalize_reference_name(name), tier), set()).add(cls)
    return result


def _reviewed_tasha_optional_list(record, edition):
    entry = _REVIEWED_TASHA_OPTIONAL_LISTS.get(record.get("id"))
    if edition != "2014" or not entry or record.get("reference_type") != "class_feature" or record.get("review_status") != "verified" or not reference_is_trusted(record):
        return None
    title, parent, cls, unlock, first, last, tiers = entry
    attrs = record.get("attributes") or {}
    if (normalize_reference_name(str(record.get("name") or "")) != title
        or normalize_reference_name(str(record.get("parent_class") or "")) != parent
        or normalize_reference_name(str(attrs.get("classe") or "")) != parent
        or attrs.get("tipo_contenuto") != "class_feature_spell_list"
        or str(record.get("level")) != str(unlock) or record.get("parent_subclass") or attrs.get("sottoclasse")):
        return None
    if not any(isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it"
               and ref.get("physical_sha256") == _TASHA_OPTIONAL_SOURCE_SHA
               and ref.get("physical_page_start") == first and ref.get("physical_page_end") == last
               and ref.get("source_role") in ("original_pdf_visual_editorial_summary", "original_pdf_full_page_visual_verified", "original_pdf_verified")
               for ref in record.get("source_refs") or []):
        return None
    return cls, tiers


def _exact_tasha_optional_lists(tables, edition, class_records=()):
    if edition != "2014":
        return {}
    result = {}
    for row in tables:
        exact = _reviewed_tasha_optional_list(row, edition)
        if exact:
            cls, tiers = exact
            _, _, _, unlock, first, last, _ = _REVIEWED_TASHA_OPTIONAL_LISTS[row["id"]]
            result[cls] = {
                "id": row["id"], "name": row["name"], "unlock": unlock, "tiers": tiers,
                "source": {"title": "Calderone Omnicomprensivo di Tasha", "page": first-1,
                           "physicalPage": first, "physicalPageEnd": last, "edition": "2014",
                           "verification": "owner_rule_visual_20261231"},
            }
    if result:
        for cls in _phb_class_list_ids(class_records, edition):
            if cls not in _TASHA_OWNER_PAGE_LISTS:
                continue
            name, unlock, first, last, tiers = _TASHA_OWNER_PAGE_LISTS[cls]
            result.setdefault(cls, {
                "id": f"manual-rule:tce_2020_it:optional-spells:{cls}", "name": name, "unlock": unlock, "tiers": tiers,
                "source": {"title": "Calderone Omnicomprensivo di Tasha", "page": first-1,
                           "physicalPage": first, "physicalPageEnd": last, "edition": "2014",
                           "verification": "owner_rule_visual_20270101"},
            })
    return result


def optional_spell_membership(tables, edition, class_records=()):
    """Positive choices only from reviewed, structured Tasha lists.
    Missing/empty tiers are not evidence of exclusion or automatic access.
    """
    if edition != "2014":
        return {}
    class_names = {"bardo": "bard", "chierico": "cleric", "druido": "druid", "mago": "wizard",
                   "paladino": "paladin", "ranger": "ranger", "esploratore": "ranger", "stregone": "sorcerer", "warlock": "warlock"}
    tables = list(tables)
    result = {}
    for cls, info in _exact_tasha_optional_lists(tables, edition, class_records).items():
        for level, names in info["tiers"].items():
            for name in names:
                result.setdefault((normalize_reference_name(name), level), set()).add(cls)
    for row in tables:
        reviewed = _reviewed_tasha_optional_list(row, edition)
        if reviewed:
            cls, tiers = reviewed
            for level, names in tiers.items():
                for name in names:
                    result.setdefault((normalize_reference_name(name), level), set()).add(cls)
            continue
        attrs = row.get("attributes") or {}
        standard = row.get("reference_type") == "class_feature" and attrs.get("tipo_contenuto") == "class_feature_spell_list" and _source(row, edition)
        # Warlock's reviewed list is a separate table, not the empty
        # duplicated feature record. Gate the precise original source.
        warlock_table = row.get("reference_type") == "other" and normalize_reference_name(str(row.get("name") or "")) == "lista incantesimi aggiuntivi del warlock" and attrs.get("tipo_contenuto") == "tabella_incantesimi" and row.get("review_status") == "verified" and reference_is_trusted(row) and any(
            isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it" and ref.get("source_role") == "original_pdf_full_page_visual_verified" and ref.get("physical_page_start") == 75
            for ref in row.get("source_refs") or []
        )
        if not standard and not warlock_table:
            continue
        if not any(isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it" for ref in row.get("source_refs") or []):
            continue
        cls = class_names.get(normalize_reference_name(str(attrs.get("classe") or "")))
        if not cls or attrs.get("sottoclasse"):
            continue
        tiers = attrs.get("livelli_lista_incantesimi") if warlock_table else attrs.get("spell_list")
        if not isinstance(tiers, list):
            continue
        for tier in tiers:
            if not isinstance(tier, dict):
                continue
            level = str(tier.get("livello", "")) if warlock_table else str(tier.get("spell_level", tier.get("level", "")))
            if warlock_table and normalize_reference_name(level) == "trucchetti":
                level = "0"
            names = tier.get("incantesimi") if warlock_table else tier.get("spells")
            if not level.isdigit() or not 0 <= int(level) <= 9 or not isinstance(names, list):
                continue
            for name in names:
                if isinstance(name, str) and normalize_reference_name(name):
                    key = (normalize_reference_name(name), int(level))
                    result.setdefault(key, set()).add(cls)
    return result


def spirit_session_spell_cards(records, already_projected, edition):
    """The College of Spirits can learn a verified divination/necromancy spell
    from any class, including supplemental spells with no positive base-list
    index. Expose a separate read-only mechanics projection, never ordinary
    class membership, and never duplicate conflicting existing card projections.
    """
    if edition != "2014":
        return []
    existing = {(normalize_reference_name(str(c.get("name", ""))), str((c.get("attributes") or {}).get("livello", "")))
                for c in already_projected}
    eligible = []
    for row in records:
        attrs = row.get("attributes") or {}
        level = str(attrs.get("livello", ""))
        school = normalize_reference_name(str(attrs.get("scuola", "")))
        key = (normalize_reference_name(str(row.get("name", ""))), level)
        if (row.get("reference_type") != "spell" or not level.isdigit() or not 0 <= int(level) <= 6
                or school not in ("divinazione", "necromanzia", "divination", "necromancy") or key in existing
                or not _source(row, edition) or not any(isinstance(r, dict) and r.get("ruleset") == "2014"
                    and r.get("source_status") == "active" and r.get("source_text_scope") != "heading_only"
                    for r in row.get("source_refs") or [])):
            continue
        eligible.append(row)
    access = [{"name": row["name"], "spellLevel": int(row["attributes"]["livello"])} for row in eligible]
    return subclass_spell_cards(eligible, access, edition)


# Tasha's owner Italian original, physical page 66 (printed 65), verified
# optional replacement table. Only grant the five listed spell mechanics;
# do not add them to the ordinary base spell list or create a card.
PRIMAL_AWARENESS_TIERS = (("Parlare con gli Animali", 1), ("Percezione delle Bestie", 2),
                          ("Parlare con i Vegetali", 3), ("Localizza Creatura", 4),
                          ("Comunione con la Natura", 5))


def primal_awareness_spell_cards(records, already_projected, feature_records, edition):
    if edition != "2014":
        return []
    trusted = any(
        row.get("id") == "ref_3d09d2100c994441a790833d6272f973"
        and row.get("reference_type") == "class_feature"
        and normalize_reference_name(str(row.get("name", ""))) == "consapevolezza primitiva"
        and normalize_reference_name(str(row.get("parent_class", ""))) in ("esploratore", "ranger")
        and str(row.get("level")) == "3" and _source(row, edition)
        and any(isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it"
                and ref.get("physical_sha256") == "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"
                and ref.get("physical_page_start") == ref.get("physical_page_end") == 66
                for ref in row.get("source_refs") or [])
        for row in feature_records
    )
    if not trusted:
        return []
    existing = {(normalize_reference_name(str(c.get("name", ""))), str((c.get("attributes") or {}).get("livello", "")))
                for c in already_projected}
    access = [{"name": name, "spellLevel": tier} for name, tier in PRIMAL_AWARENESS_TIERS
              if (normalize_reference_name(name), str(tier)) not in existing]
    return subclass_spell_cards(records, access, edition)


def invocation_spell_cards(records, already_projected, edition):
    """Separately expose verified spell mechanics used by invocation grants."""
    if edition != "2014":
        return []
    existing = {(normalize_reference_name(str(c.get("name", ""))), str((c.get("attributes") or {}).get("livello", ""))) for c in already_projected}
    access = [{"name": name, "spellLevel": tier} for tier, names in INVOCATION_SPELL_TIERS.items() for name in names if (name, str(tier)) not in existing]
    return subclass_spell_cards(records, access, edition)


def _reviewed_xgte_spell_source(row, edition):
    """Exact licensed Xanathar spell row; never infer membership from a heading."""
    if (edition != "2014" or row.get("reference_type") != "spell"
            or row.get("review_status") != "verified" or not reference_is_trusted(row)):
        return False
    # Retain the prior stricter source/metadata gate for the reviewed
    # reaction. A derived Ranger extract or a wrong physical page cannot
    # acquire mechanical authority through the broader list index.
    if normalize_reference_name(str(row.get("name") or "")) == "assorbire elementi":
        return _reviewed_absorb_elements(row, edition)
    return any(
        isinstance(ref, dict) and ref.get("logical_source_id") == "xgte_2017_it"
        and ref.get("ruleset") == "2014" and ref.get("source_status") == "active"
        and ref.get("source_role") in ("authority", "authority_original_italian_pdf_read_full_spell")
        and ref.get("authority_class") == "licensed_translation"
        and type(ref.get("page")) is int and 151 <= ref["page"] <= 172
        and ref.get("source_text_scope") not in ("heading_only", "headings_only", "section_headings_only")
        for ref in row.get("source_refs") or []
    )


def _xgte_class_spell_membership():
    result = {}
    for cls, tiers in XGTE_CLASS_SPELL_LISTS.items():
        for level, names in tiers.items():
            for name in names:
                result.setdefault((normalize_reference_name(name), level), set()).add(cls)
    return result


def base_spell_access(records, edition, artificer_tables=(), optional_tables=(), class_records=()):
    """Match the licensed base lists to actual verified owner spell records.

    SRD membership is a positive index, not proof about optional sources.
    The supplemental Ranger audit is an independent positive signal.
    """
    if edition != "2014":
        return []
    result = {}
    records = list(records)
    artificer_tables = list(artificer_tables)
    art_tiers = _artificer_spell_tiers(artificer_tables)
    exact_art_tiers = _artificer_spell_tiers(artificer_tables, exact_page=True)
    phb = _phb_verified_class_spell_membership(class_records, edition)
    xgte = _xgte_class_spell_membership()
    # Canonical verified identity survives duplicate records and arbitrary
    # ordering; a legacy duplicate cannot demote a proven core choice.
    xgte_keys = {(normalize_reference_name(row["name"]), int(row["attributes"]["livello"]))
                 for row in records if _reviewed_xgte_spell_source(row, edition)
                 and isinstance(row.get("name"), str)
                 and str((row.get("attributes") or {}).get("livello", "")).isdigit()}
    optional = optional_spell_membership(optional_tables, edition, class_records)
    for row in records:
        source = _source(row, edition)
        reviewed = _reviewed_phb_domain_spell(row, edition) if not source else None
        if reviewed:
            source = reviewed[0]
        if not source or row.get("reference_type") != "spell" or not isinstance(row.get("id"), str):
            continue
        name, attrs = (reviewed[1], {**(row.get("attributes") or {}), **reviewed[2]}) if reviewed else (row.get("name"), row.get("attributes") or {})
        level = str(attrs.get("livello", ""))
        if not isinstance(name, str) or not level.isdigit() or not 0 <= int(level) <= 9:
            continue
        key = (normalize_reference_name(name), int(level))
        core = set(SRD_SPELL_CLASSES.get(key, ())) | phb.get(key, set())
        if key in xgte_keys:
            core.update(xgte.get(key, ()))
        if _reviewed_absorb_elements(row, edition):
            core.update(("druid", "wizard", "ranger", "sorcerer"))
        extra = optional.get(key, set())
        classes = set(core)
        # Explicit class fields in a verified spell record are positive
        # source evidence, unlike editable collection card metadata.
        class_names = {"bardo": "bard", "bard": "bard", "chierico": "cleric", "cleric": "cleric", "druido": "druid", "druid": "druid", "mago": "wizard", "wizard": "wizard", "paladino": "paladin", "paladin": "paladin", "ranger": "ranger", "esploratore": "ranger", "stregone": "sorcerer", "sorcerer": "sorcerer", "warlock": "warlock", "artefice": "artificer", "artificer": "artificer"}
        raw_classes = attrs.get("classi")
        if isinstance(raw_classes, str):
            raw_classes = re.split(r"[,;/]", raw_classes)
        if isinstance(raw_classes, list):
            classes.update(class_names[k] for value in raw_classes if isinstance(value, str) and (k := normalize_reference_name(value)) in class_names)
        if (key[1] in art_tiers and key[0] in ARTIFICER_SPELL_TIERS.get(key[1], ())
                and (key[0] not in _ARTIFICER_NEWLY_VERIFIED.get(key[1], ()) or key[1] in exact_art_tiers)):
            classes.add("artificer")
        ranger = attrs.get("ranger_class_spell_list_20261028")
        if isinstance(ranger, dict) and ranger.get("class") == "Ranger" and str(ranger.get("class_spell_level")) == level and ranger.get("source_is_class_spell_list_not_new_spell") is True and ranger.get("original_Italian_canonical_spell_preserved") is True and normalize_reference_name(ranger.get("support_spell_name", "")) == key[0]:
            classes.add("ranger")
        if key in result:
            classes.update(result[key]["classes"])
        # A Tasha optional membership must not silently become ordinary
        # because a historical editable/structured label also names that class.
        # Independently verified core membership still wins.
        classes -= extra - core
        if not classes and not extra:
            continue
        result[key] = {"name": name, "spellLevel": int(level), "classes": sorted(classes),
                       "coreIndexed": bool(core) or result.get(key, {}).get("coreIndexed", False)}
        if extra - classes:
            result[key]["optionalClasses"] = sorted(extra - classes)
            result[key]["optionalIndexed"] = True
    return [result[k] for k in sorted(result)]


def class_spell_list_coverage(class_records, optional_tables, access, spell_cards, edition, *, artificer_tables=(), xgte_spell_records=()):
    """Report exact source membership separately from an individual spell's effect automation."""
    if edition != "2014":
        return []
    class_records = list(class_records)
    indexes = {(normalize_reference_name(row["name"]), row["spellLevel"]): row for row in access}
    playable = {(normalize_reference_name(row["name"]), int(row["attributes"]["livello"])) for row in spell_cards
                if isinstance(row.get("attributes"), dict) and str(row["attributes"].get("livello", "")).isdigit()
                and row["attributes"].get("tempo_lancio") and row["attributes"].get("durata")}
    lists = []
    def add(cls, kind, name, tiers, source, unlock, rid=None):
        expected = [(name, level) for level, names in tiers.items() for name in names]
        missing = []
        for spell, level in expected:
            key = (normalize_reference_name(spell), level)
            index = indexes.get(key, {})
            valid = cls in index.get("classes", []) if kind in ("base", "supplement") else cls in index.get("optionalClasses", []) or cls in index.get("classes", [])
            if not valid or key not in playable:
                missing.append({"name": spell, "spellLevel": level, "reason": "membership" if not valid else "mechanics"})
        lists.append({"classId": cls, "kind": kind, "name": name, "unlock": unlock, "source": source,
                      "expected": len(expected), "available": len(expected)-len(missing), "missing": missing,
                      "complete": not missing, **({"id": rid} if rid else {})})
    for cls in sorted(_phb_class_list_ids(class_records, edition)):
        first, last = PHB_CLASS_LIST_PAGES[cls]
        add(cls, "base", "Incantesimi (lista del Manuale del Giocatore)", PHB_CLASS_SPELL_LISTS[cls],
            {"title": "Manuale del Giocatore", "page": first, "physicalPage": first,
             "physicalPageEnd": last, "edition": "2014", "verification": "owner_rule_visual_20270101"}, 2 if cls in ("paladin", "ranger") else 1)
    # A reviewed Xanathar spell source establishes this supplement is in
    # the owner's active catalogue. Report every expected class membership,
    # including absent or mechanically incomplete cards, without granting
    # any spell that is not backed by a verified actual record.
    if any(_reviewed_xgte_spell_source(row, edition) for row in xgte_spell_records):
        for cls, tiers in XGTE_CLASS_SPELL_LISTS.items():
            first, last = XGTE_CLASS_LIST_PAGES[cls]
            add(cls, "supplement", "Incantesimi (lista di Xanathar)", tiers,
                {"title": "Guida Onnicomprensiva di Xanathar", "page": first, "physicalPage": first,
                 "physicalPageEnd": last, "edition": "2014", "verification": "owner_rule_visual_20270102"},
                2 if cls in ("paladin", "ranger") else 1)
    if _artificer_spell_tiers(artificer_tables, exact_page=True) == set(ARTIFICER_SPELL_TIERS):
        add("artificer", "base", "Incantesimi (lista dell’Artefice)", ARTIFICER_SPELL_TIERS,
            {"title": "Calderone Omnicomprensivo di Tasha", "page": 12, "physicalPage": 13,
             "physicalPageEnd": 13, "edition": "2014", "verification": "owner_rule_visual_20270102"}, 1)
    for cls, info in _exact_tasha_optional_lists(optional_tables, edition, class_records).items():
        add(cls, "optional", info["name"], info["tiers"], info["source"], info["unlock"], info["id"])
    return lists
