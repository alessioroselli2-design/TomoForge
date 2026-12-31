from class_play_catalog import class_play_catalog, subclass_spell_cards


def base(name, kind, attrs, refs=None):
    return {"id": name, "name": name, "reference_type": kind, "attributes": attrs, "review_status": "verified",
            "source_refs": refs or [{"source_title": "Manuale", "ruleset": "2014", "source_status": "active", "page": 76}]}


def test_verified_progression_and_legacy_reviewed_weapon_table():
    rogue = base("Ladro", "class", {"riepilogo_progressione_per_livello": {"1": "Attacco Furtivo", "2": "Azione Scaltra"}})
    weapon = base("Pugnale", "weapon", {"categoria_arma": "semplice_mischia", "proprieta": "Accurata, Lancio, Leggera",
                  "phb_2014_full_equipment_table_independent_qa_20261028": {"weapon_cost_damage_type_checked": True}},
                  [{"edition": "2014", "logical_source_id": "phb_2014_it", "page": 149, "source_role": "owner_original_pdf_visual_checked"}])
    bad = {**weapon, "name": "Non verificato", "review_status": "needs_review"}
    catalog = class_play_catalog([rogue, weapon, bad], "2014")
    assert catalog["classes"][0]["progression"][0]["label"] == "Attacco Furtivo"
    assert len(catalog["weapons"]) == 1
    assert catalog["weapons"][0]["finesse"] and catalog["weapons"][0]["thrown"] and catalog["weapons"][0]["light"]
    assert class_play_catalog([rogue, weapon], "2024")["weapons"] == []


def test_only_verified_phb_spells_no_description_or_raw_text():
    spell = base("Dardo Incantato", "spell", {"livello": 1, "tempo_lancio": "1 azione", "durata": "Istantanea"},
                 [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it"}])
    catalog = class_play_catalog([spell, {**spell, "name": "Altro incantesimo"}], "2014")
    assert len(catalog["spells"]) == 1
    assert catalog["spells"][0]["id"].startswith("demo:")
    assert "description" not in catalog["spells"][0]


def test_verified_infusions_and_replica_tables_project_eligibility_only():
    refs = [{"logical_source_id": "tce_2020_it", "source_role": "owner_original_pdf_visual_verified", "page": 22}]
    weapon = base("Colpo Ripetuto", "class_feature", {"tipo_contenuto": "infusione_artefice", "livello": 2}, refs)
    replacement = base("Ritorno Dell'Arma", "class_feature", {"tipo_contenuto": "infusione", "livello": 2}, refs)
    table = base("Oggetti Replicabili (Artefice Di 2° Livello)", "other", {"tipo_contenuto": "tabella_repliche", "numero_oggetti_tabella": 2}, refs)
    table["full_text"] = "Oggetto Magico | Sintonia Borsa conservante | No Bacchetta dei segreti | No"
    rows = class_play_catalog([weapon, replacement, table, {**weapon, "review_status": "needs_review"}], "2014")
    assert [r["target"] for r in rows["infusions"]] == ["ammunition", "thrown"]
    assert {r["name"] for r in rows["replicas"]} == {"Borsa conservante", "Bacchetta dei segreti"}
    assert "full_text" not in rows["replicas"][0]
    assert class_play_catalog([weapon], "2024")["infusions"] == []


def test_verified_supported_talents_and_invocations():
    feat = base("Robusto", "feat", {})
    invocation = base("Armatura delle Ombre", "class_feature", {})
    catalog = class_play_catalog([feat, invocation, base("Sconosciuto", "feat", {})], "2014")
    assert [r["name"] for r in catalog["feats"]] == ["Robusto"]
    assert [r["key"] for r in catalog["invocations"]] == ["armor"]


def test_audit_inventory_preserves_verified_unassociated_records_without_source_text():
    feature = base("Esempio", "class_feature", {"classe_genitore": "Chierico", "livello": 3})
    missing_source = {**base("Edizione ignota", "class_feature", {}), "source_refs": [], "parent_class": "Chierico"}
    talent = base("Non ancora collegato", "feat", {})
    catalog = class_play_catalog([feature, missing_source, talent], "2014")
    assert len(catalog["featureInventory"]) == 2
    assert catalog["featureInventory"][0]["level"] == 3
    assert catalog["featureInventory"][1]["source"] is None
    assert catalog["featInventory"][0]["name"] == "Non ancora collegato"
    assert catalog["feats"] == []
    assert all("full_text" not in row for row in catalog["featureInventory"])


def test_subclass_spell_access_tracks_own_level_source_and_preparation_mode():
    life = base("Dominio della Vita", "subclass",
                {"incantesimi_dominio_per_livello": {"1": ["Benedizione", "Cura Ferite"], "3": ["Arma Spirituale", "Ristorare Inferiore"]}, "classe": "Chierico"})
    fiend = base("L'Immondo", "subclass",
                 {"incantesimi_ampliati_per_livello": {"3": ["Palla di Fuoco", "Nube Maleodorante"]}, "classe": "Warlock"})
    land = base("Incantesimi del Circolo", "class_feature", {"incantesimi_circolo_per_terreno": {"Costa": {"3": ["Immagine Speculare", "Passo Velato"]}}, "classe": "Druido", "sottoclasse": "Circolo della Terra"})
    conquest = base("Incantesimi del Giuramento di Conquista", "class_feature", {"classe": "Paladino", "sottoclasse": "Giuramento di Conquista"})
    unverified = {**life, "id": "unverified", "review_status": "needs_review"}
    rows = class_play_catalog([life, fiend, land, conquest, unverified], "2014")["spellAccess"]
    assert len(rows) == 18
    assert next(r for r in rows if r["name"] == "Arma Spirituale")["classLevel"] == 3
    assert next(r for r in rows if r["name"] == "Palla di Fuoco")["mode"] == "expanded"
    assert next(r for r in rows if r["name"] == "Palla di Fuoco")["classLevel"] == 5
    assert next(r for r in rows if r["name"] == "Passo Velato")["terrain"] == "Costa"
    assert next(r for r in rows if r["name"] == "Nube Mortale")["spellLevel"] == 5
    assert all(r["id"] != "unverified" for r in rows)
    assert class_play_catalog([life, fiend, land], "2024")["spellAccess"] == []


def test_dedicated_verified_table_supersedes_conflicting_subclass_summary():
    summary = base("Dominio della Vita", "subclass", {"classe": "Chierico",
                   "incantesimi_dominio_per_livello": {"9": ["Cura Ferite di Massa", "Resurrezione"]}})
    table = base("Incantesimi del Dominio della Vita", "class_feature",
                 {"classe": "Chierico", "sottoclasse": "Dominio della Vita"})
    results = class_play_catalog([summary, table], "2014")["spellAccess"]
    assert {r["name"] for r in results if r["classLevel"] == 9} == {"Cura Ferite di Massa", "Rianimare Morti"}
    assert len(results) == 10
    assert {r["tableKind"] for r in results} == {"reviewedFeature"}
    assert not any(r["name"] == "Resurrezione" for r in results)


def test_subclass_spell_cards_are_private_read_only_and_check_level():
    refs = [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it"}]
    spell = base("Palla di Fuoco", "spell", {"livello": "3", "durata": "Istantanea", "tempo_lancio": "1 azione"}, refs)
    spell["full_text"] = "Excluded source prose"
    access = [{"name": "Palla di Fuoco", "spellLevel": 3}, {"name": "Resurrezione", "spellLevel": 5}]
    mismatch = base("Resurrezione", "spell", {"livello": "7", "durata": "Istantanea", "tempo_lancio": "1 ora"}, refs)
    cards = subclass_spell_cards([spell, mismatch], access, "2014")
    assert len(cards) == 1
    assert cards[0]["id"].startswith("reference:")
    assert cards[0]["referenceOnly"] is True
    assert cards[0]["attributes"]["livello"] == 3
    assert "full_text" not in cards[0]
    assert "description" not in cards[0]
    assert subclass_spell_cards([spell, mismatch], access, "2024") == []
    conflict = {**spell, "id": "conflict", "attributes": {**spell["attributes"], "tempo_lancio": "1 reazione"}}
    assert subclass_spell_cards([spell, conflict], access, "2014") == []


def test_star_map_and_celestial_cantrips_are_verified_grants():
    stars = base("Circolo delle Stelle", "subclass", {"classe": "Druido"})
    celestial = base("Trucchetti Bonus (Celestiale)", "class_feature", {"classe": "Warlock", "sottoclasse": "Il Celestiale"})
    rows = class_play_catalog([stars, celestial], "2014")["spellAccess"]
    assert {r["name"] for r in rows} == {"Guida", "Dardo Tracciante", "Fiamma Sacra", "Luce"}
    bolt = next(r for r in rows if r["name"] == "Dardo Tracciante")
    assert bolt["freeFeature"] == "star-bolt" and bolt["requires"] == "star-map"
    assert bolt["classLevel"] == 2 and bolt["spellLevel"] == 1


def test_base_spell_membership_requires_verified_exact_spell_record():
    from class_play_catalog import base_spell_access
    from srd_2014_spell_classes import SRD_SPELL_CLASSES
    assert len(SRD_SPELL_CLASSES) == 319
    magic = base("Dardo Incantato", "spell", {"livello": 1})
    cure = base("Cura Ferite", "spell", {"livello": 1})
    invalid = base("Scudo", "spell", {"livello": 2})
    unknown = base("Incantesimo sconosciuto", "spell", {"livello": 1})
    unreviewed = {**base("Luce", "spell", {"livello": 0}), "review_status": "needs_review"}
    rows = {r["name"]: r for r in base_spell_access([magic, cure, invalid, unknown, unreviewed], "2014")}
    assert set(rows) == {"Dardo Incantato", "Cura Ferite"}
    assert rows["Dardo Incantato"]["classes"] == ["sorcerer", "wizard"]
    assert rows["Cura Ferite"]["classes"] == ["bard", "cleric", "druid", "paladin", "ranger"]
    assert base_spell_access([magic], "2024") == []


def test_artificer_partial_positive_list_requires_reviewed_tier():
    from class_play_catalog import base_spell_access
    cure = base("Cura Ferite", "spell", {"livello": 1})
    table = base("1° Livello", "other", {"classe": "Artefice", "tipo_contenuto": "spell_list"},
                 [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_visual_section_verified", "physical_page_start": 13}])
    assert "artificer" in base_spell_access([cure], "2014", [table])[0]["classes"]
    assert "artificer" not in base_spell_access([cure], "2014", [{**table, "review_status": "needs_review"}])[0]["classes"]


def test_verified_explicit_class_and_ranger_support_only():
    from class_play_catalog import base_spell_access
    spell = base("Esempio", "spell", {"livello": 1, "classi": ["Bardo", "Chierico"]})
    assert base_spell_access([spell], "2014")[0]["classes"] == ["bard", "cleric"]
    audit = {"class": "Ranger", "class_spell_level": "1", "support_spell_name": "Esempio", "source_is_class_spell_list_not_new_spell": True, "original_Italian_canonical_spell_preserved": True}
    supported = base("Esempio", "spell", {"livello": 1, "ranger_class_spell_list_20261028": audit})
    assert base_spell_access([supported], "2014")[0]["classes"] == ["ranger"]
    unsupported = base("Altro", "spell", {"livello": 1, "ranger_class_spell_list_20261028": audit})
    assert base_spell_access([unsupported], "2014") == []


def test_ritual_tag_is_projected_from_verified_spell_metadata():
    from class_play_catalog import subclass_spell_cards
    spell = base("Individuazione del Magico", "spell", {"livello": 1, "tempo_lancio": "1 azione", "durata": "10 minuti", "rituale": "Sì"})
    rows = subclass_spell_cards([spell], [{"name": spell["name"], "spellLevel": 1}], "2014")
    assert rows[0]["attributes"]["rituale"] is True
    assert "full_text" not in rows[0]
    contradictory = {**spell, "id": "other", "attributes": {**spell["attributes"], "rituale": False}}
    rows = subclass_spell_cards([spell, contradictory], [{"name": spell["name"], "spellLevel": 1}], "2014")
    assert rows[0]["attributes"]["rituale"] is None


def test_optional_tasha_spell_lists_do_not_replace_base_membership():
    from class_play_catalog import base_spell_access
    command = base("Comando", "spell", {"livello": 1})
    source = [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_visual_editorial_summary", "physical_page_start": 28}]
    table = base("Incantesimi del Bardo Aggiuntivi", "class_feature", {
        "classe": "Bardo", "tipo_contenuto": "class_feature_spell_list",
        "spell_list": [{"spell_level": 1, "spells": ["Comando"]}, {"spell_level": 2, "spells": ["Comando"]}],
    }, source)
    row = base_spell_access([command], "2014", optional_tables=[table])[0]
    assert "bard" not in row["classes"]
    assert row["optionalClasses"] == ["bard"]
    assert "optionalClasses" not in base_spell_access([command], "2014", optional_tables=[{**table, "review_status": "needs_review"}])[0]
    assert base_spell_access([command], "2024", optional_tables=[table]) == []


def test_warlock_tasha_uses_exact_reviewed_table_instead_of_empty_duplicate_feature():
    from class_play_catalog import base_spell_access
    spell = base("Esempio", "spell", {"livello": 3})
    cantrip = base("Trucchetto Esempio", "spell", {"livello": 0})
    table = base("Lista Incantesimi Aggiuntivi del Warlock", "other", {
        "classe": "Warlock", "tipo_contenuto": "tabella_incantesimi",
        "livelli_lista_incantesimi": [{"livello": "Trucchetti", "incantesimi": [cantrip["name"]]}, {"livello": 3, "incantesimi": [spell["name"]]}],
    }, [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_full_page_visual_verified", "physical_page_start": 75}])
    rows = base_spell_access([spell, cantrip], "2014", optional_tables=[table])
    assert len(rows) == 2
    assert all(r["classes"] == [] and r["optionalClasses"] == ["warlock"] for r in rows)
    assert base_spell_access([spell], "2014", optional_tables=[{**table, "name": "Tabella non identificata"}]) == []


def test_catalog_exposes_supported_feat_aliases_for_real_character_advancement():
    names = ["Maestro in Armi Pesanti", "Tiratore di Prima", "Esperto in Balestre",
             "Aggressore Selvaggio", "Attaccante Selvaggio", "Carica", "Maestro d'Armi"]
    records = [base(name, "feat", {}) for name in names]
    records += [{**base("Fortunato", "feat", {}), "review_status": "needs_review"},
                base("Robusto", "feat", {}, [{"ruleset": "2024", "source_status": "active"}])]
    assert [row["name"] for row in class_play_catalog(records, "2014")["feats"]] == names
    assert class_play_catalog(records, "2024")["feats"] == []


def test_verified_tool_table_alias_and_artisan_classification():
    refs = [{"logical_source_id": "phb_2014_it", "source_role": "owner_original_pdf_visual_verified", "physical_page_start": 154}]
    attrs = {"phb_2014_riga_originale_p154_verificata": True}
    tools = [base(name, "tool", attrs, refs) for name in ("Scorte da Calzolaio", "Strumenti da Calzolaio", "Flauto", "Utensili da Cuoco")]
    tools += [base("Non verificato", "tool", {}, refs)]
    catalog = class_play_catalog(tools, "2014")["tools"]
    assert {row["name"]: row["kind"] for row in catalog} == {"Strumenti da Calzolaio": "artisan", "Flauto": "other", "Utensili da Cuoco": "artisan"}
    assert all(row["source"]["edition"] == "2014" and row["source"]["page"] == 154 for row in catalog)
    assert class_play_catalog(tools, "2024")["tools"] == []


def test_skilled_is_exposed_only_from_verified_2014_record():
    row = base("Abile", "feat", {})
    assert class_play_catalog([row], "2014")["feats"][0]["name"] == "Abile"
    assert class_play_catalog([row], "2024")["feats"] == []


def test_tasha_metamagic_adept_uses_verified_original_2014_system_source():
    row = base("Adepto di Metamagia", "feat", {}, [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_visual_editorial_feat", "physical_page_start": 80}])
    assert class_play_catalog([row], "2014")["feats"][0]["source"]["page"] == 80
    assert class_play_catalog([row], "2024")["feats"] == []


def test_phb_positive_mechanical_index_enriches_only_matching_verified_original_spells():
    refs = [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it"}]
    rows = [base("Palla di Fuoco", "spell", {"livello": 3, "durata": "Istantanea", "tempo_lancio": "1 azione"}, refs),
            base("Raggio di Gelo", "spell", {"livello": 0, "durata": "Istantanea", "tempo_lancio": "1 azione"}, refs),
            base("Cura Ferite", "spell", {"livello": 1, "durata": "Istantanea", "tempo_lancio": "1 azione"}, refs),
            base("Invisibilità", "spell", {"livello": 2, "durata": "1 ora", "tempo_lancio": "1 azione"}, refs)]
    access = [{"name": r["name"], "spellLevel": r["attributes"]["livello"]} for r in rows]
    projected = {r["name"]: r["attributes"] for r in subclass_spell_cards(rows, access, "2014")}
    assert projected["Palla di Fuoco"]["tipi_danno"] == ["fuoco"]
    assert projected["Palla di Fuoco"]["tiro_salvezza"] == "destrezza"
    assert projected["Raggio di Gelo"]["attacco_incantesimo"] == "ranged"
    assert projected["Cura Ferite"]["bersagli_massimi"] == 1
    assert projected["Invisibilità"]["bersagli_aumento_slot"] is True
    unverified = [{**rows[0], "review_status": "needs_review"}]
    assert subclass_spell_cards(unverified, access, "2014") == []
    other_source = [base("Palla di Fuoco", "spell", rows[0]["attributes"])]
    assert subclass_spell_cards(other_source, access, "2014")[0]["attributes"]["tipi_danno"] is None

def test_extended_reviewed_spell_facts_keep_single_creature_and_variable_damage_distinct():
    from phb_2014_spell_mechanics import phb_spell_mechanics
    assert phb_spell_mechanics("deflagrazione occulta", 0)["attacco_incantesimo"] == "ranged"
    assert phb_spell_mechanics("deflagrazione occulta", 0)["tipi_danno"] == ["forza"]
    assert phb_spell_mechanics("guardiani spirituali", 3)["tiro_salvezza"] == "saggezza"
    assert phb_spell_mechanics("guardiani spirituali", 3)["tipi_danno"] == ["radioso", "necrotico"]
    assert phb_spell_mechanics("globo cromatico", 1)["bersagli_massimi"] == 1
    assert phb_spell_mechanics("velocita", 3)["bersagli_aumento_slot"] is False
    assert phb_spell_mechanics("esilio", 4)["bersagli_aumento_slot"] is True
    assert "bersagli_massimi" not in phb_spell_mechanics("fatale", 9)
    assert "bersagli_massimi" not in phb_spell_mechanics("freccia acida di melf", 2)
    assert phb_spell_mechanics("evoca raffica", 3)["infligge_danno"] is True
    assert "tipi_danno" not in phb_spell_mechanics("evoca raffica", 3)
    assert phb_spell_mechanics("guardiani spirituali", 2) == {}

def test_damage_dice_profile_is_only_projected_for_simple_verified_rolls():
    from phb_2014_spell_mechanics import phb_spell_mechanics
    assert phb_spell_mechanics("palla di fuoco", 3)["danno_dadi_verificati"] == {
        "count": 8, "sides": 6, "up": 1, "mode": "save", "saveSuccess": "half", "fixed": 0}
    assert phb_spell_mechanics("deflagrazione occulta", 0)["danno_dadi_verificati"]["per"] == "beam"
    assert "danno_dadi_verificati" not in phb_spell_mechanics("guardiani spirituali", 3)


def test_legacy_verified_manual_pages_can_be_linked_without_reclassifying_unverified_records():
    ref = {"logical_source_id": "vrgr_2021_it", "source_role": "original_owner_pdf_visual_check", "physical_page_start": 30}
    good = base("Esempio", "class_feature", {"classe_genitore": "Bardo"}, [ref])
    only_heading = base("Solo titolo", "class_feature", {}, [{**ref, "source_role": "owner_original_pdf_visual_heading_level_verified"}])
    no_page = base("Pagina ignota", "class_feature", {}, [{**ref, "physical_page_start": None}])
    retired = base("Fonte ritirata", "class_feature", {}, [{**ref, "source_status": "archived"}])
    wrong_edition = base("Regolamento diverso", "class_feature", {}, [{**ref, "ruleset": "2024"}])
    unknown_source = base("Fonte ignota", "feat", {}, [{**ref, "logical_source_id": "unknown"}])
    pending = {**base("Da verificare", "class_feature", {}, [ref]), "review_status": "needs_review"}
    c = class_play_catalog([good, only_heading, no_page, retired, wrong_edition, unknown_source, pending], "2014")
    assert c["featureInventory"][0]["source"] == {"title": "Guida di Van Richten a Ravenloft", "page": 30, "edition": "2014"}
    assert all(r["source"] is None for r in c["featureInventory"][1:])
    assert c["featInventory"][0]["source"] is None
    assert class_play_catalog([good], "2024")["featureInventory"][0]["source"] is None


def test_explicit_legacy_spanish_feat_support_is_not_a_second_playable_talent():
    canonical = base("Osservatore", "feat", {})
    canonical["id"] = "canonical"
    marker = {"excluded_from_cards_and_pending_only": True, "canonical_double_verified": True, "canonical_Italian_feat_record_id": "canonical"}
    support = base("OSSERVATORE", "feat", {"tomoForge_20261028_legacy_spanish_feat_support": marker})
    support["id"] = "support"
    catalog = class_play_catalog([support, canonical], "2014")
    assert [r["id"] for r in catalog["featInventory"]] == ["canonical"]
    assert [r["id"] for r in catalog["feats"]] == ["canonical"]
    assert [r["id"] for r in class_play_catalog([support], "2014")["featInventory"]] == ["support"]
    wrong = {**canonical, "name": "Altro talento"}
    assert len(class_play_catalog([support, wrong], "2014")["featInventory"]) == 2


def test_periodic_damage_profiles_are_separate_from_immediate_damage_and_edition_projection():
    from phb_2014_spell_mechanics import phb_spell_mechanics

    moon = phb_spell_mechanics("bagliore lunare", 2)
    assert "danno_dadi_verificati" not in moon
    assert moon["danno_periodico_verificato"] == {
        "count": 2, "sides": 10, "up": 1, "mode": "save", "saveSuccess": "half",
        "fixed": 0, "triggers": ["start", "enter"], "damageTypes": ["radioso"],
        "save": "costituzione", "move": {"action": "action", "meters": 18, "later": True},
        "shapechanger": True,
    }
    daggers = phb_spell_mechanics("nube di pugnali", 2)["danno_periodico_verificato"]
    assert daggers["count"] == 4 and daggers["up"] == 2 and daggers["mode"] == "direct"
    sphere = phb_spell_mechanics("sfera infuocata", 2)["danno_periodico_verificato"]
    assert sphere["triggers"] == ["end", "ram"] and sphere["move"]["action"] == "bonus"
    guardians = phb_spell_mechanics("guardiani spirituali", 3)["danno_periodico_verificato"]
    assert guardians["damageTypes"] == ["radioso", "necrotico"] and guardians["designations"] is True
    assert phb_spell_mechanics("bagliore lunare", 3) == {}
    assert "danno_periodico_verificato" not in phb_spell_mechanics("palla di fuoco", 3)


def test_death_ward_is_verified_only_for_canonical_2014_source_and_level():
    refs = [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it"}]
    attrs = {"livello": 4, "durata": "8 ore", "tempo_lancio": "1 azione", "gittata": "Contatto"}
    row = base("Interdizione alla morte", "spell", attrs, refs)
    access = [{"name": row["name"], "spellLevel": 4}]
    assert subclass_spell_cards([row], access, "2014")[0]["attributes"]["death_ward_verified"] is True
    assert "death_ward_verified" not in subclass_spell_cards([base(row["name"], "spell", attrs)], access, "2014")[0]["attributes"]
    from phb_2014_spell_mechanics import phb_spell_mechanics
    assert phb_spell_mechanics("interdizione alla morte", 3) == {}


def test_component_profiles_use_verified_complete_rows_without_exposing_material_prose():
    from class_play_catalog import _verified_cast_components
    assert _verified_cast_components("V, S") == {"verbal": True, "somatic": True, "material": False, "materialExempt": True}
    assert _verified_cast_components("V, S, M (semi e un frammento di pietra)")["materialExempt"] is True
    assert _verified_cast_components("V, S, M (diamanti del valore di almeno 300 mo)")["materialExempt"] is False
    assert _verified_cast_components("V, S, M (un ramo che l’incantesimo consuma)")["materialExempt"] is False
    assert _verified_cast_components("V, S, M")["materialExempt"] is None
    assert _verified_cast_components("dati incompleti") is None
    refs = [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it"}]
    attrs = {"livello": 1, "durata": "Istantanea", "tempo_lancio": "1 azione", "componenti": "V, S"}
    row = base("Cura Ferite", "spell", attrs, refs)
    access = [{"name": row["name"], "spellLevel": 1}]
    profile = subclass_spell_cards([row], access, "2014")[0]["attributes"]
    assert profile["casting_components_verified"]["material"] is False
    assert "componenti" not in profile
    conflicting = {**row, "id": "other", "attributes": {**attrs, "componenti": "V, S, M (polvere)"}}
    assert "casting_components_verified" not in subclass_spell_cards([row, conflicting], access, "2014")[0]["attributes"]
    headings = [{**refs[0], "source_text_scope": "heading_only"}]
    assert "casting_components_verified" not in subclass_spell_cards([base(row["name"], "spell", attrs, headings)], access, "2014")[0]["attributes"]


def test_canonical_inspiring_leader_is_available_as_verified_feat():
    feat = base("Condottiero Ispiratore", "feat", {}, [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it"}])
    got = class_play_catalog([feat], "2014")["feats"]
    assert got[0]["name"] == "Condottiero Ispiratore"
    assert class_play_catalog([{**feat, "review_status": "needs_review"}], "2014")["feats"] == []


def test_additional_verified_phb_feats_are_selectable_without_exposing_other_editions():
    names = ["Guaritore", "Linguista", "Adepto Elementale"]
    rows = [base(name, "feat", {}) for name in names]
    assert [row["name"] for row in class_play_catalog(rows, "2014")["feats"]] == names
    assert class_play_catalog(rows, "2024")["feats"] == []


def test_gloom_stalker_magic_grants_one_spell_per_ranger_tier_in_2014():
    row = base("Magia del Cacciatore delle Tenebre", "class_feature", {
        "classe_genitore": "Esploratore", "sottoclasse_genitore": "Cacciatore delle Tenebre", "livello": 3
    })
    grants = class_play_catalog([row], "2014")["spellAccess"]
    assert [(r["classLevel"], r["spellLevel"], r["name"], r["mode"]) for r in grants] == [
        (3, 1, "Camuffare Se Stesso", "prepared"), (5, 2, "Trucco della Corda", "prepared"),
        (9, 3, "Paura", "prepared"), (13, 4, "Invisibilità Superiore", "prepared"), (17, 5, "Sembrare", "prepared")
    ]
    assert class_play_catalog([row], "2024")["spellAccess"] == []


def test_shepherd_summon_projection_uses_only_positive_2014_source_and_real_hit_dice():
    from summon_catalog import summon_catalog
    beast = base("Lupo", "monster", {"tipo_creatura": "Bestia", "punti_ferita": "11 (2d8+2)", "grado_sfida": "1/4"})
    fey = base("Folletto", "monster", {"tipo_creatura": "Folletto", "punti_ferita": "7 (2d6)", "grado_sfida": "1/4"})
    missing = base("Nessuna formula", "monster", {"tipo_creatura": "Bestia", "punti_ferita": "15", "grado_sfida": "1"})
    rows = summon_catalog([beast, fey, missing, {**beast, "review_status": "needs_review"}], "2014")
    assert [(r["name"], r["kind"], r["baseHP"], r["hitDice"], r["cr"]) for r in rows] == [("Lupo", "beast", 11, 2, .25), ("Folletto", "fey", 7, 2, .25)]
    assert summon_catalog([beast], "2024") == []


def test_horizon_walker_magic_grants_one_spell_per_ranger_tier_in_2014():
    row = base("Magia del Viandante dell'Orizzonte", "class_feature", {
        "classe_genitore": "Esploratore", "sottoclasse_genitore": "Viandante dell'Orizzonte", "livello": 3
    })
    grants = class_play_catalog([row], "2014")["spellAccess"]
    assert [(r["classLevel"], r["spellLevel"], r["name"], r["mode"]) for r in grants] == [
        (3, 1, "Protezione dal Bene e dal Male", "prepared"), (5, 2, "Passo Velato", "prepared"),
        (9, 3, "Velocità", "prepared"), (13, 4, "Esilio", "prepared"), (17, 5, "Cerchio di Teletrasporto", "prepared")
    ]
    assert class_play_catalog([row], "2024")["spellAccess"] == []


def test_monster_slayer_magic_grants_one_spell_per_ranger_tier_in_2014():
    row = base("Magia dell'Uccisore di Mostri", "class_feature", {
        "classe_genitore": "Esploratore", "sottoclasse_genitore": "Uccisore di Mostri", "livello": 3
    })
    grants = class_play_catalog([row], "2014")["spellAccess"]
    assert [(r["classLevel"], r["spellLevel"], r["name"], r["mode"]) for r in grants] == [
        (3, 1, "Protezione dal Bene e dal Male", "prepared"), (5, 2, "Zona di Verità", "prepared"),
        (9, 3, "Cerchio Magico", "prepared"), (13, 4, "Esilio", "prepared"), (17, 5, "Blocca Mostri", "prepared")
    ]
    assert class_play_catalog([row], "2024")["spellAccess"] == []


def test_mental_half_feats_project_only_with_verified_source():
    names = ["Contaminazione Fatata", "Contaminazione Ombrosa", "Telecinesi", "Telepatia", "Abilità Impeccabile", "Cuoco", "Adepto Marziale", "Rudimenti da Guerriero", "Adepto Occulto", "Martello Vivente", "Stile Penetrante", "Bisturi da Battaglia", "Costituzione Infernale", "Tempra Nanica", "Precisione Elfica", "Seconda Possibilità", "Agilità Tarchiata", "Prodigio", "Iniziato Alla Magia", "Incantatore Rituale", "Lottatore Da Taverna", "Lottatore", "Combattente In Sella"]
    rows = [base(name, "feat", {}) for name in names]
    rows.append({**base("Contaminazione Fatata", "feat", {}), "id": "unverified-mental", "source_refs": [], "review_status": "needs_review"})
    result = class_play_catalog(rows, "2014")
    assert set(r["name"] for r in result["feats"]) == set(names)
    assert all(r["id"] != "unverified-mental" for r in result["feats"])


def test_legacy_patron_heading_identity_unlocks_subclass_not_spell_access():
    raven = {"logical_source_id": "vrgr_2021_it", "source_role": "owner_original_italian_scanned_manual",
             "sha256": "7d8e6479f592df1630fc3abb02d3612a1d8514b3faff8d558288005185980209",
             "physical_page_start": 30, "physical_page_end": 31, "source_text_scope": "section_headings_only"}
    scan = {"source_role": "owner_original_scan_visual_source_2014", "filename": "owner-scag.pdf",
            "sha256": "a0fabb873bc91ad528f542400c4764b03d82ffa3f3b497491b240570d3ef2dc2",
            "physical_page_start": 144, "physical_page_end": 145, "source_text_scope": "headings_only"}
    identity = {"logical_source_id": "scag_2015_it", "source_role": "owner_original_source_identity_only",
                "filename": scan["filename"], "physical_sha256": scan["sha256"]}
    attrs = {"classe_genitore": "Warlock", "progressione_privilegi": {"1": ["Privilegio"]},
             "incantesimi_ampliati_per_livello": {"1": ["Benedizione"]}}
    undead = base("Il Non Morto", "subclass", attrs, [raven])
    undying = base("L'Imperituro", "subclass", attrs, [scan, identity])
    feature = {**base("Vita Indistruttibile", "class_feature", {"classe": "Warlock", "sottoclasse": "L'Imperituro", "livello": 14},
                      [{**scan, "source_role": "original_owner_pdf_visual_verified", "source_text_scope": "heading_only", "physical_page_end": 144}, identity]),
               "parent_subclass": "L'Imperituro"}
    projected = class_play_catalog([undead, undying, feature], "2014")
    assert [r["name"] for r in projected["subclasses"]] == ["Il Non Morto", "L'Imperituro"]
    assert all(r["source"]["verification"] == "heading_only" for r in projected["subclasses"])
    assert projected["featureInventory"][0]["source"]["page"] == 144
    assert projected["spellAccess"] == []
    assert class_play_catalog([undead, undying], "2024")["subclasses"] == []
    assert class_play_catalog([{**undead, "source_refs": [{**raven, "sha256": "invalid"}]},
                               {**undying, "source_refs": [scan, {**identity, "physical_sha256": "invalid"}]}], "2014")["subclasses"] == []
    assert class_play_catalog([{**undead, "source_refs": [{**raven, "edition": "2024"}]}], "2014")["subclasses"] == []
    assert class_play_catalog([{**undead, "review_status": "needs_review"}], "2014")["subclasses"] == []


def test_tasha_sorcerer_exact_owner_table_and_consumed_component_identity():
    from class_play_catalog import class_play_catalog, _verified_cast_components
    def feature(name, subclass, page):
        return {"id": "test-" + name, "name": name, "reference_type": "class_feature",
                "review_status": "verified", "parent_class": "Stregone", "parent_subclass": subclass,
                "level": "1", "attributes": {"classe": "Stregone", "livello": 1, "sottoclasse": subclass},
                "source_refs": [{"sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e",
                                 "filename": "Calderone-Omnicomprensivo-di-TASHA.pdf",
                                 "source_role": "original_owner_Italian_PDF_visual_verified",
                                 "physical_page_start": page, "physical_page_end": page, "source_text_scope": "heading_only"}]}
    mental = feature("Incantesimi Psionici", "Mente Aberrante", 73)
    clock = feature("Magia Meccanica", "Anima Meccanica", 71)
    rows = class_play_catalog([mental, clock], "2014")["spellAccess"]
    assert len(rows) == 21 and all(r["originBonus"] and r["source"]["verification"] == "owner_table_visual_20261231" for r in rows)
    assert any(r["name"] == "Scheggia della Mente" and r["spellLevel"] == 0 and r["classLevel"] == 1 for r in rows)
    assert any(r["name"] == "Evoca Costrutto" and r["spellLevel"] == 4 and r["classLevel"] == 7 for r in rows)
    assert class_play_catalog([mental, clock], "2024")["spellAccess"] == []
    for field, value in [("sha256", "wrong"), ("physical_page_start", 74), ("source_role", "unverified")]:
        forged = feature("Incantesimi Psionici", "Mente Aberrante", 73)
        forged["source_refs"][0][field] = value
        assert class_play_catalog([forged], "2014")["spellAccess"] == []
    assert _verified_cast_components("V, S, M (gemma del valore di 300 mo)")["materialConsumed"] is False
    assert _verified_cast_components("V, S, M (polvere che l'incantesimo consuma)")["materialConsumed"] is True


def test_tasha_origin_spell_cards_restore_exact_owner_spell_sources():
    from class_play_catalog import subclass_spell_cards
    names = [("Evoca Aberrazione", 4, 107, 108, "original_pdf_full_spell_visual_verified"),
             ("Evoca Costrutto", 4, 110, 110, "original_pdf_full_spell_visual_verified"),
             ("Evoca Folletto", 3, 111, 111, "original_pdf_full_spell_visual_verified"),
             ("Scheggia della Mente", 0, 115, 115, "original_pdf_full_spell_checked")]
    rows = []
    for name, level, start, end, role in names:
        rows.append({"id": "test-" + name, "name": name, "reference_type": "spell", "review_status": "verified",
                     "attributes": {"livello": level, "tempo_lancio": "1 azione",
                                    "durata": "1 round" if level == 0 else "Concentrazione, fino a 1 ora",
                                    "componenti": "V" if level == 0 else "V, S, M (gemma del valore di almeno 400 mo)"},
                     "source_refs": [{"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf",
                                      "source_role": role, "physical_sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e",
                                      "logical_source_id": "tce_2020_it", "physical_page_start": start, "physical_page_end": end}]})
    access = [{"name": n, "spellLevel": l} for n, l, *_ in names]
    cards = subclass_spell_cards(rows, access, "2014")
    assert len(cards) == 4
    mind = next(r for r in cards if r["name"] == "Scheggia della Mente")
    assert mind["attributes"]["danno_dadi_verificati"]["sides"] == 6 and mind["attributes"]["casting_components_verified"]["verbal"] is True
    aberration = next(r for r in cards if r["name"] == "Evoca Aberrazione")
    assert aberration["attributes"]["casting_components_verified"]["materialConsumed"] is False
    rows[0]["source_refs"][0]["physical_sha256"] = "wrong"
    assert len(subclass_spell_cards(rows, access, "2014")) == 3
    assert subclass_spell_cards(rows, access, "2024") == []


def test_tasha_druid_circle_table_exact_original_source():
    from class_play_catalog import class_play_catalog
    def feature(name, subclass, start, end):
        return {"id": "test-" + name, "name": name, "reference_type": "class_feature", "review_status": "verified",
                "parent_class": "Druido", "parent_subclass": subclass, "level": "2",
                "attributes": {"classe": "Druido", "livello": 2, "sottoclasse": subclass},
                "source_refs": [{"sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e",
                                 "filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "source_role": "original_owner_pdf_visual_verified",
                                 "physical_page_start": start, "physical_page_end": end, "source_text_scope": "heading_only"}]}
    spore = feature("Incantesimi del Circolo delle Spore", "Circolo delle Spore", 39, 40)
    fire = feature("Incantesimi del Circolo della Fiamma", "Circolo della Fiamma", 37, 37)
    rows = class_play_catalog([spore, fire], "2014")["spellAccess"]
    assert len(rows) == 19 and all(r["mode"] == "prepared" for r in rows)
    assert any(r["name"] == "Tocco Gelido" and r["spellLevel"] == 0 and r["classLevel"] == 2 for r in rows)
    assert any(r["name"] == "Mani Brucianti" and r["spellLevel"] == 1 and r["classLevel"] == 2 for r in rows)
    spore["source_refs"][0]["physical_page_end"] = 39
    assert len(class_play_catalog([spore, fire], "2014")["spellAccess"]) == 10
    assert class_play_catalog([spore, fire], "2024")["spellAccess"] == []

def test_tasha_ranger_source_exact_spell_tables():
    def row(name, sub, level, page):
        return {"id": "test-" + name, "name": name, "reference_type": "class_feature", "review_status": "verified",
                "parent_class": "Esploratore", "parent_subclass": sub, "level": level,
                "attributes": {"classe": "Esploratore", "sottoclasse": sub, "livello": level},
                "source_refs": [{"sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e",
                                 "filename": "Calderone-Omnicomprensivo-di-TASHA.pdf",
                                 "source_role": "original_owner_Italian_PDF_image_review",
                                 "physical_page_start": page, "physical_page_end": page}]}
    rows = [row("Magia del Custode degli Sciami", "Custode degli Sciami", 3, 67),
            row("Magia del Viandante Fatato", "Viandante Fatato", 3, 68),
            row("Rinforzi Fatati", "Viandante Fatato", 11, 69)]
    access = class_play_catalog(rows, "2014")["spellAccess"]
    assert len(access) == 12
    assert any(r["name"] == "Mano Magica" and r["spellLevel"] == 0 and r["classLevel"] == 3 for r in access)
    assert any(r["name"] == "Evoca Folletto" and r["spellLevel"] == 3 and r["classLevel"] == 11 for r in access)
    assert any(r["name"] == "Fuorviare" and r["spellLevel"] == 5 and r["classLevel"] == 17 for r in access)
    assert class_play_catalog(rows, "2024")["spellAccess"] == []
    rows[0]["source_refs"][0]["physical_page_start"] = 68
    assert len(class_play_catalog(rows, "2014")["spellAccess"]) == 6


def test_exact_owner_drakewarden_identity_and_draconic_gift():
    sha = "f844e50d4c69ba2989bd7e221bbe70038e0a56f25cc3eada1825933ce0d4547a"
    filename = "950799222-D-D-5e-Il-Tesoro-dei-Draghi-di-Fizban.pdf"
    sub = {"id": "drake", "name": "Guardiano dei Draghi", "reference_type": "subclass",
           "review_status": "verified", "parent_class": "Esploratore",
           "attributes": {"classe_genitore": "Esploratore", "privilegi_per_livello": {"3": ["Compagno Drago", "Dono Draconico"]}},
           "source_refs": [{"sha256": sha, "filename": filename, "source_role": "owner_original_italian_scanned_manual",
                            "physical_page_start": 16, "physical_page_end": 17}]}
    gift = {"id": "gift", "name": "Dono Draconico", "reference_type": "class_feature",
            "review_status": "verified", "parent_class": "Esploratore", "parent_subclass": "Guardiano dei Draghi",
            "level": "3", "attributes": {"classe": "Esploratore", "sottoclasse": "Guardiano dei Draghi", "livello": 3},
            "source_refs": [{"sha256": sha, "filename": filename, "source_role": "Italian_owner_original_manual_visual_check",
                             "physical_page_start": 16, "physical_page_end": 16}]}
    catalog = class_play_catalog([sub, gift], "2014")
    assert len(catalog["subclasses"]) == 1
    assert catalog["subclasses"][0]["source"]["verification"] == "heading_only"
    access = catalog["spellAccess"]
    assert len(access) == 1 and access[0]["name"] == "Taumaturgia" and access[0]["classLevel"] == 3 and access[0]["spellLevel"] == 0
    assert class_play_catalog([sub, gift], "2024")["spellAccess"] == []
    gift["source_refs"][0]["sha256"] = "wrong"
    assert class_play_catalog([sub, gift], "2014")["spellAccess"] == []


def test_monk_exact_reviewed_astral_and_elemental_owner_source():
    from class_play_catalog import _source
    astral = {"id": "ref_089a1df462a082618a61a8e98e03d4e9", "name": "Corpo del Sé Astrale", "reference_type": "class_feature",
              "review_status": "verified", "parent_class": "Monaco", "parent_subclass": "Via del Sé Astrale", "level": "11",
              "attributes": {"classe": "Monaco", "livello": 11},
              "source_refs": [{"sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e",
                               "filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "source_role": "original_owner_PDF_visual_verified",
                               "physical_page_end": 58, "physical_page_start": 58, "source_text_scope": "heading_only"}]}
    assert _source(astral, "2014")["verification"] == "owner_rule_visual_20261231"
    assert _source(astral, "2024") is None
    assert _source({**astral, "id": "unknown"}, "2014") is None
    assert _source({**astral, "level": "6"}, "2014") is None
    elemental = {"id": "ref_f7ae796187ff5d3a2bdead465145d238", "name": "Sintonia Elementale", "reference_type": "class_feature",
                 "review_status": "verified", "parent_class": "Monaco", "parent_subclass": "Via dei Quattro Elementi", "level": "3",
                 "attributes": {"livello": 3},
                 "source_refs": [{"sha256": "22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad",
                                  "filename": "731764731-D-D-Manual-Del-Jugador-5e.pdf", "source_role": "Spanish_2014_original_PHB_source_checked",
                                  "physical_page_end": 200, "physical_page_start": 200},
                                 {"ruleset": "2014", "source_role": "catalog_association_only", "logical_source_id": "phb_2014_it",
                                  "source_key": "Manuale_del_giocatore__1787259882002.pdf"}]}
    assert _source(elemental, "2014")["page"] == 94
    assert _source({**elemental, "source_refs": elemental["source_refs"][:1]}, "2014") is None
    assert _source({**elemental, "parent_subclass": "Via della Mano Aperta"}, "2014") is None
    additional = {**elemental, "id": "ref_5fe769467d694fb000c14b971246a750",
                  "name": "Disciplina Elementale Aggiuntiva (11° livello)", "level": "11",
                  "attributes": {"livello": 11},
                  "source_refs": [{**elemental["source_refs"][0], "physical_page_start": 201, "physical_page_end": 201},
                                  elemental["source_refs"][1]]}
    assert _source(additional, "2014")["page"] == 93
    assert _source({**additional, "level": "17"}, "2014") is None
