"""Small owner-scoped projections for class-rule play and the preview classroom."""
import re
from phb_2014_spell_mechanics import phb_spell_mechanics

INVOCATION_RULES = {
    "deflagrazione agonizzante": "agonizing", "deflagrazione respingente": "repelling",
    "vista del diavolo": "devil", "lancia occulta": "spear", "balzo ultraterreno": "leap", "armatura delle ombre": "armor", "vigore immondo": "vigor",
    "maschera dei mille volti": "mask", "visioni velate": "visions", "vista dell occulto": "sight", "libro degli antichi segreti": "ancient-secrets", "lama assetata": "thirsting-blade", "arma del patto migliorata": "improved-pact-weapon",
}
ADVANCE_FEAT_NAMES = {"lottatore da taverna", "lottatore", "combattente in sella", "iniziato alla magia", "incantatore rituale", "costituzione infernale", "tempra nanica", "precisione elfica", "seconda possibilita", "agilita tarchiata", "prodigio", "martello vivente", "stile penetrante", "bisturi da battaglia", "adepto marziale", "rudimenti da guerriero", "adepto occulto", "abilita impeccabile", "cuoco", "contaminazione fatata", "contaminazione ombrosa", "telecinesi", "telepatia", "guaritore", "adepto elementale", "linguista", "condottiero ispiratore", "adepto di metamagia", "sterminatore di maghi", "abile", "robusto", "allerta", "tough", "alert", "resiliente", "osservatore", "atleta", "mente acuta", "attore", "fortunato", "combattente a due armi", "esperto di dungeon", "maestro delle armature pesanti", "maestro delle armature medie", "mobilita", "tenace", "incantatore da guerra", "corazze leggere", "corazze medie", "corazze pesanti", "maestro d armi possenti", "tiratore scelto", "maestro delle armi su asta", "esperto di balestre", "sentinella", "duellante difensivo", "maestro degli scudi", "maestro in armi pesanti", "tiratore di prima", "esperto in balestre", "aggressore selvaggio", "attaccante selvaggio", "carica", "maestro d armi"}

PLAY_SPELL_NAMES = {"dardo incantato", "cura ferite", "benedizione", "marchio del cacciatore", "deflagrazione occulta", "sortilegio", "parola guaritrice", "guida", "dissolvi magie", "palla di fuoco", "scudo", "armatura magica", "vita falsata", "camuffare se stesso", "immagine silenziosa", "individuazione del magico", "salto", "trova famiglio"}

from reference_library import normalize_reference_name, reference_is_trusted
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


def _source(record, edition):
    if record.get("review_status") != "verified" or not reference_is_trusted(record):
        return None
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
    return (_reviewed_monk_source(record, edition) or _reviewed_drake_source(record, edition) or _reviewed_ranger_source(record, edition) or _reviewed_druid_circle_table_source(record, edition) or _reviewed_sorcerer_table_source(record, edition) or _reviewed_tasha_origin_spell_source(record, edition)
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
                tiers.append({"id": row["id"], "name": name.strip(), "parent": parent,
                    "subclass": sub, "classLevel": 2 * level - 1 if expanded else level,
                    "spellLevel": spell_level(level), "mode": kind, "source": source, "tableKind": "reviewedFeature" if reviewed else "structured",
                    **({"terrain": terrain} if terrain else {})})

    if p == "chierico":
        add(attrs.get("incantesimi_dominio_per_livello"), "prepared", (1, 3, 5, 7, 9), lambda n: (n + 1) // 2)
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
    if manual and (p, s) == manual[:2]:
        if manual[2]:
            add(manual[3], "expanded", (1, 2, 3, 4, 5), lambda n: n, expanded=True, reviewed=True)
        elif p == "chierico":
            add(manual[3], "prepared", (1, 3, 5, 7, 9), lambda n: (n + 1) // 2, reviewed=True)
        else:
            add(manual[3], "prepared", (3, 5, 9, 13, 17), lambda n: (n + 3) // 4, reviewed=True)
    return tiers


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


def class_play_catalog(records, edition):
    classes, subclasses, weapons, spells, infusions, replicas, gear, feats, invocations = [], [], [], [], [], [], [], [], []
    feature_inventory, feat_inventory = [], []
    tool_catalog = {}
    spell_access = {}
    seen = set()
    records = list(records)
    canonical_feats = {r["id"]: r for r in records if r.get("reference_type") == "feat" and isinstance(r.get("id"), str) and r.get("review_status") == "verified" and reference_is_trusted(r)}
    for row in records:
        # Explicit historical Spanish supporting copies must not appear as
        # separate playable talents or missing rules when the canonical record
        # is present. If the canonical row is missing, keep the inventory visible.
        if _historical_feat_support(row, canonical_feats):
            continue
        name, rid, kind = row.get("name"), row.get("id"), row.get("reference_type")
        if not isinstance(name, str) or not name or not isinstance(rid, str) or len(name) > 160:
            continue
        if rid in seen:
            continue
        seen.add(rid)
        attrs = row.get("attributes") or {}
        source = _source(row, edition)
        if kind in ("class_feature", "feat") and row.get("review_status") == "verified" and reference_is_trusted(row):
            parent = row.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe")
            subclass = row.get("parent_subclass") or attrs.get("sottoclasse_genitore") or attrs.get("sottoclasse")
            level = row.get("level") or attrs.get("livello") or attrs.get("prerequisito_livello_artefice")
            item = {"id": rid, "name": name, "source": source, "parent": parent if isinstance(parent, str) else "", "subclass": subclass if isinstance(subclass, str) else "", "level": int(level) if str(level).isdigit() and 1 <= int(level) <= 20 else None}
            (feature_inventory if kind == "class_feature" else feat_inventory).append(item)
        if not source:
            continue
        for access in _spell_access(row, source):
            key = tuple(normalize_reference_name(access.get(k, "")) for k in ("parent", "subclass", "name", "terrain")) + (access["classLevel"], access["spellLevel"], access["mode"])
            if key not in spell_access or access['tableKind'] == 'reviewedFeature':
                spell_access[key] = access
        if kind in ("class", "subclass"):
            progression = _progression(attrs)
            parent = row.get("parent_class") or attrs.get("classe_genitore") or attrs.get("classe")
            item = {"id": rid, "name": name, "source": source, "progression": progression}
            if kind == "class":
                classes.append(item)
            elif isinstance(parent, str):
                subclasses.append({**item, "parent": parent})
        elif kind == "class_feature" and edition == "2014" and normalize_reference_name(name) in INVOCATION_RULES:
            invocations.append({"id": rid, "name": name, "key": INVOCATION_RULES[normalize_reference_name(name)], "source": source})
        elif kind == "feat" and edition == "2014" and normalize_reference_name(name) in ADVANCE_FEAT_NAMES:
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
            level = re.search(r"\b(2|6|10|14)\s*°", name)
            raw = str(row.get("full_text") or "")
            raw = re.sub(r"^\s*Oggetto Magico\s*\|\s*Sintonia\s*(?:---\s*\|\s*---)?", "", raw, flags=re.I)
            entries = re.findall(r"\s*([^|]+?)\s*\|\s*(S[ìi]|No)(?=\s|$)", raw, re.I)
            count = attrs.get("numero_oggetti_tabella") or attrs.get("numero_voci")
            if level and isinstance(count, int) and len(entries) == count:
                replicas.extend({"id": rid + ":" + str(i), "name": item.strip(), "level": int(level[1]), "attune": attune.casefold() != "no", "source": source} for i, (item, attune) in enumerate(entries))
        elif kind in ("armor", "shield"):
            category = normalize_reference_name(str(attrs.get("categoria_armatura") or attrs.get("categoria") or ""))
            gear.append({"id": rid, "name": name, "kind": kind, "source": source, "armorCategory": "heavy" if "pesant" in category else "medium" if "medi" in category else "light" if "legger" in category else None})
        elif kind == "weapon":
            category = attrs.get("categoria_arma")
            props = attrs.get("proprieta")
            if category not in ("semplice_mischia", "semplice_distanza", "guerra_mischia", "guerra_distanza") or not isinstance(props, str):
                continue
            # Imported table uses an explicit dash for no properties.
            norm = normalize_reference_name(props)
            words = set(norm.split())
            weapons.append({
                "id": rid, "name": name, "source": source, "category": category,
                "finesse": "accurata" in words, "thrown": "lancio" in words,
                "light": "leggera" in words or "leggero" in words, "heavy": "pesante" in words, "twoHanded": "due mani" in norm, "ammunition": "munizioni" in words,
                "properties": props,
                "damageDice": attrs.get("danno") if isinstance(attrs.get("danno"), str) and re.fullmatch(r"(?:[1-9][0-9]?d[1-9][0-9]?|[0-9])", attrs["danno"]) else None,
                "damageType": attrs.get("tipo_danno") if isinstance(attrs.get("tipo_danno"), str) else None,
            })
    # Prefer the dedicated, reviewed feature table for a tier over older
    # subclass summaries (which can contain OCR aliases or wrong spell names).
    def tier_key(r):
        return tuple(normalize_reference_name(r.get(k, "")) for k in ("parent", "subclass", "terrain")) + (r["classLevel"], r["mode"])

    reviewed_tiers = {tier_key(r) for r in spell_access.values() if r["tableKind"] == "reviewedFeature"}
    access_rows = [r for r in spell_access.values() if r["tableKind"] == "reviewedFeature" or tier_key(r) not in reviewed_tiers]
    return {"edition": edition, "classes": classes, "subclasses": subclasses, "feats": feats, "invocations": invocations,
            "weapons": sorted(weapons, key=lambda w: w["name"].casefold()), "spells": spells,
            "tools": sorted(tool_catalog.values(), key=lambda row: row["key"]),
            "featureInventory": feature_inventory, "featInventory": feat_inventory, "spellAccess": access_rows,
            "infusions": sorted(infusions, key=lambda r: (r["level"], r["name"])), "replicas": sorted(replicas, key=lambda r: (r["level"], r["name"])), "gear": gear}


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
        if not source or row.get("reference_type") != "spell" or not isinstance(row.get("id"), str):
            continue
        name = row.get("name")
        attrs = row.get("attributes") or {}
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
        primary = any(isinstance(r, dict) and r.get("logical_source_id") == "phb_2014_it" and r.get("source_status") == "active" for r in row.get("source_refs") or [])
        if primary:
            data.update(phb_spell_mechanics(key[0], level))
        tasha_spell = _reviewed_tasha_origin_spell_source(row, edition)
        if tasha_spell and key == ("scheggia della mente", 0):
            data.update({"danno_dadi_verificati": {"count": 1, "sides": 6, "up": 0, "fixed": 0, "mode": "save", "saveSuccess": "none"},
                         "tipi_danno": ["psichico"], "richiede_tiro_salvezza": True, "tiro_salvezza": "Intelligenza", "infligge_danno": True})
        # Reviewed active 2014 source, not a heading-only association; or the
        # exact source-checked spell from the local review above.
        if tasha_spell or any(isinstance(r, dict) and r.get("ruleset") == "2014" and r.get("source_status") == "active"
               and r.get("source_text_scope") != "heading_only" for r in row.get("source_refs") or []):
            profile = _verified_cast_components(attrs.get("componenti"))
            if profile is not None:
                data["casting_components_verified"] = profile
        card = {"id": "reference:" + row["id"], "reference_ids": [row["id"]], "name": name, "type": "spell",
                "attributes": data, "source": source, "referenceOnly": True}
        old = selected.get(key)
        if old is None or primary and not old[0]:
            selected[key] = (primary, card)
            conflicts.discard(key)
            ritual_conflicts.discard(key)
            component_conflicts.discard(key)
        elif primary == old[0]:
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


# Positive membership transcribed from the owner's visually reviewed Tasha
# page 13 sections. Do not treat their incomplete excerpts as exhaustive.
ARTIFICER_SPELL_TIERS = {
    0: ["creare falo","dardo di fuoco","fiotto acido","frusta di spine","guida","luce","luci danzanti","mano magica","messaggio","morsa del gelo","pietra magica","prestidigitazione","raggio di gelo","resistenza","riparare","rombo di tuono","salvare i morenti","spruzzo velenoso","stretta folgorante"],
    1: ["allarme","assorbire elementi","caduta morbida","camuffare se stesso","catapulta","cura ferite","identificare","individuazione del magico","luminescenza","passo veloce","purificare cibo e bevande","ritirata rapida","saltare","santuario","trabocchetto","unto","vita falsata"],
    2: ["aiuto","alterare se stesso","arma magica","bocca magica","caratteristica potenziata","fiamma perenne","ingrandire ridurre","invisibilita","levitazione","movimenti del ragno","pirotecnica","protezione dai veleni","ragnatela","riscaldare il metallo","ristorare inferiore","scritta celeste","scurovisione","serratura arcana","sfocatura","trucco della corda","vedere invisibilita"],
    3: ["arma elementale","camminare sull acqua","creare cibo e acqua","dissolvi magie","frecce infuocate","glifo di interdizione","intermittenza","protezione dall energia"],
    4: ["anatema elementale","fabbricare","liberta di movimento","occhio arcano","pelle di pietra","santuario privato di mordenkainen","scolpire pietra","scrigno segreto di leomund","segugio fedele di mordenkainen","sfera elastica di otiluke"],
    5: ["abilita potenziata","animare oggetti","creazione","mano di bigby","muro di pietra","ristorare superiore","trasmutare roccia"],
}
ARTIFICER_TIER_NAMES = {"trucchetti livello 0": 0, **{f"{n} livello": n for n in range(1, 6)}}


def _artificer_spell_tiers(records):
    tiers = set()
    for row in records:
        attrs = row.get("attributes") or {}
        if row.get("reference_type") != "other" or row.get("review_status") != "verified" or not reference_is_trusted(row) or attrs.get("classe") != "Artefice" or attrs.get("tipo_contenuto") != "spell_list":
            continue
        if not any(isinstance(ref, dict) and ref.get("logical_source_id") == "tce_2020_it" and ref.get("source_role") == "original_pdf_visual_section_verified" and ref.get("physical_page_start") == 13 for ref in row.get("source_refs") or []):
            continue
        tier = ARTIFICER_TIER_NAMES.get(normalize_reference_name(row.get("name", "")))
        if tier is not None:
            tiers.add(tier)
    return tiers


def optional_spell_membership(tables, edition):
    """Positive choices only from reviewed, structured Tasha lists.
    Missing/empty tiers are not evidence of exclusion or automatic access.
    """
    if edition != "2014":
        return {}
    class_names = {"bardo": "bard", "chierico": "cleric", "druido": "druid", "mago": "wizard",
                   "paladino": "paladin", "ranger": "ranger", "esploratore": "ranger", "stregone": "sorcerer", "warlock": "warlock"}
    result = {}
    for row in tables:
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


def base_spell_access(records, edition, artificer_tables=(), optional_tables=()):
    """Match the licensed base lists to actual verified owner spell records.

    SRD membership is a positive index, not proof about optional sources.
    The supplemental Ranger audit is an independent positive signal.
    """
    if edition != "2014":
        return []
    result = {}
    art_tiers = _artificer_spell_tiers(artificer_tables)
    optional = optional_spell_membership(optional_tables, edition)
    for row in records:
        source = _source(row, edition)
        if not source or row.get("reference_type") != "spell" or not isinstance(row.get("id"), str):
            continue
        name, attrs = row.get("name"), row.get("attributes") or {}
        level = str(attrs.get("livello", ""))
        if not isinstance(name, str) or not level.isdigit() or not 0 <= int(level) <= 9:
            continue
        key = (normalize_reference_name(name), int(level))
        core = SRD_SPELL_CLASSES.get(key, ())
        classes = set(core)
        # Explicit class fields in a verified spell record are positive
        # source evidence, unlike editable collection card metadata.
        class_names = {"bardo": "bard", "bard": "bard", "chierico": "cleric", "cleric": "cleric", "druido": "druid", "druid": "druid", "mago": "wizard", "wizard": "wizard", "paladino": "paladin", "paladin": "paladin", "ranger": "ranger", "esploratore": "ranger", "stregone": "sorcerer", "sorcerer": "sorcerer", "warlock": "warlock", "artefice": "artificer", "artificer": "artificer"}
        raw_classes = attrs.get("classi")
        if isinstance(raw_classes, str):
            raw_classes = re.split(r"[,;/]", raw_classes)
        if isinstance(raw_classes, list):
            classes.update(class_names[k] for value in raw_classes if isinstance(value, str) and (k := normalize_reference_name(value)) in class_names)
        if key[1] in art_tiers and key[0] in ARTIFICER_SPELL_TIERS.get(key[1], ()):
            classes.add("artificer")
        ranger = attrs.get("ranger_class_spell_list_20261028")
        if isinstance(ranger, dict) and ranger.get("class") == "Ranger" and str(ranger.get("class_spell_level")) == level and ranger.get("source_is_class_spell_list_not_new_spell") is True and ranger.get("original_Italian_canonical_spell_preserved") is True and normalize_reference_name(ranger.get("support_spell_name", "")) == key[0]:
            classes.add("ranger")
        extra = optional.get(key, set())
        if not classes and not extra:
            continue
        if key in result:
            classes.update(result[key]["classes"])
        result[key] = {"name": name, "spellLevel": int(level), "classes": sorted(classes), "coreIndexed": bool(core)}
        if extra - classes:
            result[key]["optionalClasses"] = sorted(extra - classes)
    return [result[k] for k in sorted(result)]
