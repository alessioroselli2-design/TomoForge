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
             "Aggressore Selvaggio", "Attaccante Selvaggio", "Carica", "Maestro d'Armi", "Cecchino Magico"]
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
    fire_bolt = phb_spell_mechanics("dardo di fuoco", 0)
    assert fire_bolt["bersagli_massimi"] == 1 and fire_bolt["bersagli_solo_creature"] is False
    assert fire_bolt["bersagli_aumento_slot"] is False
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


def test_magic_missile_verified_darts_are_not_attack_rolls_or_generic_damage():
    from phb_2014_spell_mechanics import phb_spell_mechanics
    facts = phb_spell_mechanics("dardo incantato", 1)
    assert facts["magic_missile_verified"] == {"base": 3, "up": 1, "sides": 4, "fixed": 1, "rangeMeters": 36, "simultaneous": True}
    assert facts["tipi_danno"] == ["forza"] and facts["infligge_danno"] is True
    assert "attacco_incantesimo" not in facts and "danno_dadi_verificati" not in facts
    assert phb_spell_mechanics("dardo incantato", 2) == {}


def test_shield_verified_reaction_profile_only_for_2014_level_one_spell():
    from phb_2014_spell_mechanics import phb_spell_mechanics
    assert phb_spell_mechanics("scudo", 1)["shield_spell_verified"] == {"armorBonus": 5, "magicMissileImmunity": True, "duration": "next-turn"}
    assert phb_spell_mechanics("scudo", 2) == {}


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


def test_recovered_mercy_dragon_exact_owner_identity():
    from class_play_catalog import _source
    mercy = {"id": "ref_c294b2212531249ac43be29737be32fc", "name": "Via della Misericordia",
             "reference_type": "subclass", "parent_class": "Monaco", "review_status": "verified",
             "attributes": {"classe_genitore": "Monaco"},
             "source_refs": [{"sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e",
                              "filename": "Calderone-Omnicomprensivo-di-TASHA.pdf",
                              "source_role": "owner_scan_original_visual_rules_audit", "physical_page_start": 59,
                              "physical_page_end": 60}]}
    dragon = {**mercy, "id": "ref_e061d7bd9665418e49e87e28587f70d7", "name": "Via del Drago Ascendente",
              "source_refs": [{"sha256": "f844e50d4c69ba2989bd7e221bbe70038e0a56f25cc3eada1825933ce0d4547a",
                               "filename": "950799222-D-D-5e-Il-Tesoro-dei-Draghi-di-Fizban.pdf",
                               "source_role": "owner_original_italian_scanned_manual",
                               "physical_page_start": 14, "physical_page_end": 15}]}
    assert _source(mercy, "2014")["verification"] == "heading_only"
    assert _source(dragon, "2014")["page"] == 14
    assert _source({**mercy, "id": "different"}, "2014") is None
    assert _source(dragon, "2024") is None
    heal = {**mercy, "reference_type": "class_feature", "id": "ref_9ceb223509c17ef51d65456b6dce7758",
            "name": "Mano Guaritrice", "parent_subclass": mercy["name"], "level": "3",
            "source_refs": [{**mercy["source_refs"][0], "source_role": "original_owner_PDF_visual_verified",
                             "physical_page_end": 59}]}
    assert _source(heal, "2014")["verification"] == "owner_rule_visual_20261231"
    assert _source({**heal, "level": "6"}, "2014") is None


def test_recovered_tasha_paladin_exact_oath_grants():
    watchers = {"id": "ref_c8bf3eceffdd5ea59b3d02bb65c3b3fb", "name": "Incantesimi di Giuramento (Sentinelle)",
                "reference_type": "class_feature", "parent_class": "Paladino", "parent_subclass": "Giuramento delle Sentinelle",
                "level": "3", "review_status": "verified", "attributes": {"livello": 3},
                "source_refs": [{"page": 62, "filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf"}]}
    glory = {**watchers, "id": "ref_7a2d9229e6300f010074b26009314c67", "name": "Incantesimi del Giuramento di Gloria",
             "parent_subclass": "Giuramento di Gloria",
             "source_refs": [{"sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e",
                              "filename": "Calderone-Omnicomprensivo-di-TASHA.pdf",
                              "source_role": "Italian_owner_original_manual_visual_check",
                              "physical_page_start": 63, "physical_page_end": 63}]}
    access = class_play_catalog([watchers, glory], "2014")["spellAccess"]
    assert len(access) == 20
    assert {r["spellLevel"] for r in access} == {1, 2, 3, 4, 5}
    assert all(r["classLevel"] in (3, 5, 9, 13, 17) and r["mode"] == "prepared" for r in access)
    assert any(r["name"] == "Velocità" and r["spellLevel"] == 3 and r["classLevel"] == 9 for r in access)
    assert any(r["name"] == "Vedere Invisibilità" and r["spellLevel"] == 2 for r in access)
    assert not class_play_catalog([{**watchers, "id": "test-not-verified"}], "2014")["spellAccess"]
    assert not class_play_catalog([watchers, glory], "2024")["spellAccess"]


def test_recovered_lunar_origin_exact_independent_spell_access():
    parent = {"id": "ref_2175fa1b80537bb0803e1dce406f39fa", "name": "Incarnazione Lunare", "reference_type": "class_feature",
              "review_status": "verified", "parent_class": "Stregone", "parent_subclass": "Stregoneria Lunare",
              "level": "1", "attributes": {"livello": 1},
              "source_refs": [{"sha256": "d867631c2344fbc8b1274478f01ad64e2f22989bf340b6b5ed8e001e63ce53a8",
                               "filename": "682072052-5e-DnD-Dragonlance-Shadow-of-the-Dragon-Queen-Mong-IcYPD5.pdf",
                               "source_role": "original_owner_English_PDF_checked",
                               "physical_page_start": 36, "physical_page_end": 36}]}
    fire = {**parent, "id": "ref_5f3b3e74ba21d5c7c1c003999d4cd28b", "name": "Fuoco Lunare"}
    access = class_play_catalog([parent, fire], "2014")["spellAccess"]
    assert len(access) == 16 and all(r.get("originBonus") for r in access)
    assert any(r["name"] == "Fiamma Sacra" and r["spellLevel"] == 0 for r in access)
    assert len([r for r in access if r["spellLevel"] == 5]) == 3
    assert not class_play_catalog([{**parent, "id": "unknown"}], "2014")["spellAccess"]
    assert not class_play_catalog([parent, fire], "2024")["spellAccess"]


def test_spirits_bard_exact_source_and_guidance_grant():
    from class_play_catalog import _source
    subclass = {"id": "ref_4a6d6854da15887a73a2eb92067d65f7", "name": "Collegio degli Spiriti", "reference_type": "subclass",
                "parent_class": "Bardo", "review_status": "verified",
                "source_refs": [{"sha256": "7d8e6479f592df1630fc3abb02d3612a1d8514b3faff8d558288005185980209",
                                 "filename": "667440680-Guida-Di-Von-Richten-a-Ravenloft.pdf",
                                 "logical_source_id": "vrgr_2021_it", "source_role": "owner_original_italian_scanned_manual",
                                 "physical_page_start": 28, "physical_page_end": 29}]}
    assert _source(subclass, "2014")["verification"] == "heading_only"
    whispers = {**subclass, "id": "ref_36405e1d41019559eca829559b482eec", "name": "Sussurri Guida", "reference_type": "class_feature",
                "parent_subclass": subclass["name"], "level": "3", "source_refs": [{**subclass["source_refs"][0],
                   "source_role": "original_owner_pdf_visual_check", "physical_page_end": 28}]}
    access = class_play_catalog([subclass, whispers], "2014")["spellAccess"]
    assert len(access) == 1 and access[0]["name"] == "Guida" and access[0]["spellLevel"] == 0 and access[0]["classLevel"] == 3
    assert not class_play_catalog([{**whispers, "id": "not-verified"}], "2014")["spellAccess"]


def test_spirit_session_extra_spells_do_not_grant_ordinary_class_membership():
    from class_play_catalog import base_spell_access, spirit_session_spell_cards
    row = {"id": "test-extra", "name": "Incantesimo di prova", "reference_type": "spell",
           "review_status": "verified",
           "attributes": {"livello": 3, "scuola": "Necromanzia", "tempo_lancio": "1 azione",
                          "durata": "Istantanea", "concentrazione": "No"},
           "source_refs": [{"filename": "Manuale.pdf", "page": 99, "logical_source_id": "test",
                            "ruleset": "2014", "source_status": "active", "source_title": "Manuale"}]}
    assert not base_spell_access([row], "2014")
    cards = spirit_session_spell_cards([row], [], "2014")
    assert len(cards) == 1 and cards[0]["name"] == row["name"] and cards[0]["referenceOnly"]
    assert not spirit_session_spell_cards([row], cards, "2014")
    assert not spirit_session_spell_cards([row], [], "2024")
    assert not spirit_session_spell_cards([{**row, "attributes": {**row["attributes"], "scuola": "Invocazione"}}], [], "2014")


def test_supplemental_active_licensed_authority_beats_derived_extraction_aid():
    root = {"name": "Legame Con Le Bestie", "reference_type": "spell", "review_status": "verified",
            "attributes": {"livello": 1, "scuola": "Divinazione", "tempo_lancio": "1 azione",
                           "durata": "Concentrazione, fino a 10 minuti", "concentrazione": "Sì"}}
    canonical = {**root, "id": "licensed", "source_refs": [{"page": 161, "filename": "Xanathar.pdf",
                 "ruleset": "2014", "source_role": "authority", "source_status": "active",
                 "authority_class": "licensed_translation", "source_title": "Guida di Xanathar"}]}
    derived = {**root, "id": "derived", "attributes": {**root["attributes"], "durata": "Concentrazione, massimo 10 minuti"},
               "source_refs": [{"page": 3, "filename": "Ranger.pdf", "ruleset": "2014",
                                "source_role": "extraction_aid", "source_status": "active",
                                "authority_class": "extraction_aid", "source_title": "Ranger"}]}
    access = [{"name": root["name"], "spellLevel": 1}]
    for rows in ([canonical, derived], [derived, canonical]):
        selected = subclass_spell_cards(rows, access, "2014")
        assert len(selected) == 1 and selected[0]["id"] == "reference:licensed"
    inconsistent = {**canonical, "id": "licensed-other", "attributes": {**root["attributes"], "tempo_lancio": "1 reazione"}}
    assert not subclass_spell_cards([canonical, inconsistent], access, "2014")


def test_scag_original_bladesinger_is_distinct_and_mastermind_aliases_do_not_duplicate():
    filename = "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf"
    def scag(rid, name, kind, parent, subclass=None):
        role = "original_SCAG_2015_rules_publicly_compared" if kind == "subclass" else "original_2015_book_and_official_errata_comparison"
        return {**base(name, kind, {"classe": parent, "privilegi_per_livello": {"6": "Attacco Extra"}}, [{"filename": filename, "logical_source_id": "scag_2015_it", "source_role": role, "page": 135 if parent == "Ladro" else 142}]), "id": rid, "parent_class": parent, "parent_subclass": subclass}
    blade = scag("ref_scag_2015_bladesinging", "Cantore della Lama", "subclass", "Mago")
    revised = base("Canto della Lama", "subclass", {"classe": "Mago"})
    master = scag("ref_scag_2015_mastermind", "Maestro degli Intrighi", "subclass", "Ladro")
    feature = scag("ref_scag_2015_misdirection", "Depistaggio", "class_feature", "Ladro", "Maestro degli Intrighi")
    canonical = {**base("Pianificatore", "subclass", {"classe": "Ladro"}), "id": "ref_fee67c9388a95da7af657b98e450debd"}
    rows = class_play_catalog([blade, revised, master, feature, canonical], "2014")
    assert {s["name"] for s in rows["subclasses"]} == {"Cantore della Lama", "Canto della Lama", "Pianificatore"}
    old = next(s for s in rows["subclasses"] if s["name"] == "Cantore della Lama")
    assert old["variant"] == "scag_2015_original" and old["source"]["page"] == 132
    assert rows["featureInventory"][0]["canonicalName"] == "Fuorviare"
    assert rows["featureInventory"][0]["name"] == "Depistaggio"
    assert rows["featureInventory"][0]["canonicalSubclass"] == "Pianificatore"
    assert rows["featureInventory"][0]["source"]["page"] == 129
    assert class_play_catalog([master, feature], "2014")["subclasses"][0]["name"] == "Maestro degli Intrighi"
    assert "canonicalSubclass" not in class_play_catalog([master, feature], "2014")["featureInventory"][0]
    bad = {**blade, "id": "unrelated"}
    assert not class_play_catalog([bad], "2014")["subclasses"]
    assert not class_play_catalog([blade], "2024")["subclasses"]


def test_warlock_owner_phb_invocation_index_can_recover_reviewed_unimported_options_read_only():
    owner_phb = base("Warlock", "class", {}, [{"logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 114}])
    without = class_play_catalog([base("Warlock", "class", {})], "2014")
    assert without["invocations"] == []
    rows = class_play_catalog([owner_phb], "2014")["invocations"]
    assert len({r["key"] for r in rows}) == len(rows) == 32
    assert all(r["referenceOnly"] and r["id"].startswith("manual-rule:phb_2014_it:") and r["source"]["page"] in (118, 119) for r in rows)
    assert {"armor", "mask", "mire-mind", "one-shadows", "gaze-two-minds"} <= {r["key"] for r in rows}
    assert class_play_catalog([owner_phb], "2024")["invocations"] == []


def test_invocation_granted_spell_projection_never_claims_ordinary_list_membership():
    from class_play_catalog import invocation_spell_cards
    spell = base("Inviare", "spell", {"livello": 3, "tempo_lancio": "1 azione", "durata": "1 round"})
    wrong = {**base("Metamorfosi", "spell", {"livello": 2, "tempo_lancio": "1 azione", "durata": "1 ora"})}
    result = invocation_spell_cards([spell, wrong], [], "2014")
    assert len(result) == 1 and result[0]["name"] == "Inviare" and result[0]["referenceOnly"]
    assert invocation_spell_cards([spell], result, "2014") == []
    assert invocation_spell_cards([spell], [], "2024") == []


def test_print_catalog_reads_only_owner_class_progression(monkeypatch):
    import asyncio
    from types import SimpleNamespace
    from fastapi import Response
    from routers import library
    calls = []
    row = base("Ladro", "class", {"riepilogo_progressione_per_livello": {"1": "Attacco Furtivo"}})

    async def read(user_id, **kwargs):
        calls.append((user_id, kwargs))
        return [row]

    monkeypatch.setattr(library, "private_reference_records", read)
    response = Response()
    result = asyncio.run(library.read_only_class_play_catalog(
        response, edition="2014", progression_only=True, user=SimpleNamespace(user_id="owner-test"), db=None,
    ))
    assert list(result) == ["edition", "classes", "subclasses"]
    assert result["classes"][0]["progression"] == [{"level": 1, "label": "Attacco Furtivo"}]
    assert calls == [("owner-test", {"db": None, "reference_types": {"class", "subclass"}, "play_metadata_only": True})]
    assert response.headers["Cache-Control"] == "private, no-store"


def test_exact_tasha_druid_reviewed_sources_recover_heading_only_provenance_without_db_edit():
    row = {**base("Forma Siderale", "class_feature", {"livello": 2}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "source_role": "original_owner_pdf_visual_verified", "source_text_scope": "heading_only", "physical_page_start": 41},
    ]), "id": "ref_9849f8a69f106e3db35d8030a6309515", "parent_class": "Druido", "parent_subclass": "Circolo delle Stelle", "level": 2}
    source = class_play_catalog([row], "2014")["featureInventory"][0]["source"]
    assert source == {"title": "Calderone Omnicomprensivo di Tasha", "page": 40, "physicalPage": 41, "edition": "2014", "verification": "owner_rule_visual_20261231"}
    for wrong in ({**row, "id": "unrelated"}, {**row, "level": 3}, {**row, "parent_subclass": "Circolo delle Spore"}, {**row, "source_refs": [{**row["source_refs"][0], "sha256": "wrong"}]}, {**row, "source_refs": [{**row["source_refs"][0], "source_status": "archived"}]}):
        assert class_play_catalog([wrong], "2014")["featureInventory"][0]["source"] is None
    assert class_play_catalog([row], "2024")["featureInventory"][0]["source"] is None


def test_exact_tasha_cleric_domain_provenance_matches_record_and_page_only():
    row = {**base("Occhi della Notte", "class_feature", {"livello": 1}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf", "page": 33},
    ]), "id": "ref_60eb355f0d3b5e0fb6463d0166dd2411", "parent_class": "Chierico", "parent_subclass": "Dominio del Crepuscolo", "level": 1}
    source = class_play_catalog([row], "2014")["featureInventory"][0]["source"]
    assert source["page"] == 32 and source["physicalPage"] == 33 and source["verification"] == "owner_rule_visual_20261231"
    wrong = {**row, "source_refs": [{**row["source_refs"][0], "page": 34}]}
    assert class_play_catalog([wrong], "2014")["featureInventory"][0]["source"] is None
    wrong = {**row, "parent_subclass": "Dominio della Pace"}
    assert class_play_catalog([wrong], "2014")["featureInventory"][0]["source"] is None


def test_exact_tasha_cleric_domain_tables_have_two_always_prepared_per_odd_class_level():
    defs = [("ref_1d2551a566d9545b946fe6497bf5227e", "Dominio del Crepuscolo", 32, "Luminescenza", "Fuorviare"),
            ("ref_aebdee9e026f5b2cab5f01fa4903abcc", "Dominio dell'Ordine", 34, "Comando", "Dominare Persone"),
            ("ref_c52cab1a9cdf5d7bae9ed70e768d5f16", "Dominio della Pace", 35, "Eroismo", "Ristorare Superiore")]
    for rid, domain, physical, first, last in defs:
        row = {**base(f"Incantesimi del {domain}", "class_feature", {"livello": 1}, [
            {"filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf", "page": physical},
        ]), "id": rid, "parent_class": "Chierico", "parent_subclass": domain, "level": 1}
        tiers = class_play_catalog([row], "2014")["spellAccess"]
        assert len(tiers) == 10
        assert sorted((x["classLevel"], x["spellLevel"]) for x in tiers) == [(n, (n + 1) // 2) for n in (1, 1, 3, 3, 5, 5, 7, 7, 9, 9)]
        assert all(x["mode"] == "prepared" and x["source"]["physicalPage"] == physical for x in tiers)
        assert any(x["name"] == first and x["classLevel"] == 1 for x in tiers)
        assert any(x["name"] == last and x["classLevel"] == 9 for x in tiers)
        assert not class_play_catalog([{**row, "id": "unrelated"}], "2014")["spellAccess"]


def test_exact_legacy_domain_spell_alias_uses_owner_phb_review_without_creating_new_record():
    row = {**base("Zona Della Verità", "spell", {"livello": 2, "tempo_lancio": "1 azione", "durata": "10 minuti", "componenti": "V, S"}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf", "page": 879, "language": "es"},
    ]), "id": "ref_c655921388965ac896554c3446611cdc", "source_language": "es", "translation_status": "translated"}
    access = [{"name": "Zona di Verità", "spellLevel": 2}]
    cards = subclass_spell_cards([row], access, "2014")
    assert len(cards) == 1 and cards[0]["name"] == "Zona di Verità"
    assert cards[0]["reference_ids"] == [row["id"]] and cards[0]["referenceOnly"]
    assert cards[0]["source"]["page"] == 289 and cards[0]["attributes"]["tiro_salvezza"] == "carisma"
    assert not subclass_spell_cards([{**row, "id": "unrelated"}], access, "2014")


def test_exact_optional_divine_power_reference_is_recovered_without_database_change():
    row = {**base("Imbrigliare Il Potere Divino", "class_feature", {"livello": 2}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf", "page": 32},
    ]), "id": "ref_5cfb3019e08a500289c9d950530a8216", "parent_class": "Chierico", "parent_subclass": "", "level": 2}
    source = class_play_catalog([row], "2014")["featureInventory"][0]["source"]
    assert source["page"] == 31 and source["physicalPage"] == 32
    actual = {**row, "source_refs": [*row["source_refs"], {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "source_role": "owner_original_pdf_visual_verified", "logical_source_id": "tce_2020_it", "physical_sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "physical_page_start": 32, "physical_page_end": 32}]}
    assert class_play_catalog([actual], "2014")["featureInventory"][0]["source"] == source
    for wrong in ({**row, "level": 3}, {**row, "parent_class": "Paladino"}, {**row, "id": "other"}):
        assert class_play_catalog([wrong], "2014")["featureInventory"][0]["source"] is None


def test_tasha_fighter_exact_legacy_alias_and_printed_page_recovery():
    row = {**base("Statura Gigantesca", "class_feature", {"livello": 10}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "physical_page_start": 45, "physical_page_end": 45, "source_text_scope": "heading_only"},
    ]), "id": "ref_7ba3b2202cd0bf33fd7f97174f5e4e0d", "parent_class": "Guerriero", "parent_subclass": "Cavaliere Runico", "level": 10}
    entry = class_play_catalog([row], "2014")["featureInventory"][0]
    assert entry["canonicalName"] == "Statura Torreggiante" and entry["source"]["page"] == 44
    for wrong in ({**row, "level": 11}, {**row, "parent_subclass": "Guerriero Psionico"}, {**row, "source_refs": [{**row["source_refs"][0], "physical_page_start": 46}]}):
        entry = class_play_catalog([wrong], "2014")["featureInventory"][0]
        assert entry["source"] is None and "canonicalName" not in entry


def test_tasha_barbarian_exact_optional_training_and_source_page():
    row = {**base("Conoscenza Primordiale", "class_feature", {"livello": 3}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf", "page": 25},
    ]), "id": "ref_8c6112a8c1395e4a8044e4f0e42b28f4", "parent_class": "Barbaro", "parent_subclass": "", "level": 3}
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"]["physicalPage"] == 25
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"]["page"] == 24
    unrelated = {**row, "parent_class": "Guerriero"}
    assert class_play_catalog([unrelated], "2014")["featureInventory"][0]["source"] is None


def test_tasha_bard_exact_creation_and_eloquence_provenance():
    row = {**base("Arte Oratoria", "class_feature", {"livello": 3}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "physical_page_start": 29, "source_text_scope": "heading_only"},
    ]), "id": "ref_43c8e339846c9f1afcbbf690ba99c693", "parent_class": "Bardo", "parent_subclass": "Collegio dell'Eloquenza", "level": 3}
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"]["page"] == 28
    assert class_play_catalog([{**row, "parent_subclass": "Collegio della Creazione"}], "2014")["featureInventory"][0]["source"] is None


def test_tasha_rogue_exact_soulknife_and_steady_aim_sources():
    row = {**base("Potere Psionico (Lama Spirituale)", "class_feature", {"livello": 3}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "physical_page_start": 51, "source_text_scope": "heading_only"},
    ]), "id": "ref_bd3bb8804dcc93ce91e1f3551f390de9", "parent_class": "Ladro", "parent_subclass": "Lama Spirituale", "level": 3}
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"]["page"] == 50
    assert class_play_catalog([{**row, "parent_class": "Guerriero"}], "2014")["featureInventory"][0]["source"] is None
    aim = {**base("Mira Ferma", "class_feature", {"livello": 3}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf", "page": 49},
    ]), "id": "ref_5970d5a8df885a4fa8187d540ae71430", "parent_class": "Ladro", "parent_subclass": "", "level": 3}
    assert class_play_catalog([aim], "2014")["featureInventory"][0]["source"]["page"] == 48
    assert class_play_catalog([{**aim, "level": 2}], "2014")["featureInventory"][0]["source"] is None


def test_phb_druid_spanish_legacy_identity_uses_verified_italian_rule_and_name():
    owner = {**base("Druido", "class", {}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 65},
    ]), "id": "test-druid-owner"}
    row = {**base("Passo della Terra", "class_feature", {"livello": 6}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e.pdf", "source_role": "owner_original_Spanish_PDF_verified", "source_text_scope": "heading_only", "physical_page_start": 133},
    ]), "id": "ref_58a9a0c92fbb259e908a15096e847caf", "parent_class": "Druido", "parent_subclass": "Circolo della Terra", "level": 6}
    item = class_play_catalog([owner, row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 69 and item["canonicalName"] == "Andatura sul Territorio"
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"] is None
    wrong = {**row, "level": 7}
    assert class_play_catalog([owner, wrong], "2014")["featureInventory"][0]["source"] is None


def test_phb_paladin_exact_legacy_identity_uses_verified_italian_rule_and_name():
    owner = {**base("Paladino", "class", {}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 96},
    ]), "id": "test-paladin-owner"}
    row = {**base("Incanalare Divinità: Arma Sacra", "class_feature", {"livello": 3}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e.pdf", "source_role": "owner_Spanish_original_pdf_checked", "source_text_scope": "heading_only", "physical_page_start": 212, "physical_page_end": 212},
    ]), "id": "ref_a36bf08e7dc368612dca5731f0e8e488", "parent_class": "Paladino", "parent_subclass": "Giuramento di Dedizione", "level": 3}
    item = class_play_catalog([owner, row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 99 and item["canonicalName"] == "Incanalare Divinità: Arma Consacrata"
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"] is None
    for wrong in ({**row, "level": 7}, {**row, "parent_subclass": "Giuramento degli Antichi"}, {**row, "source_refs": [{**row["source_refs"][0], "physical_page_end": 213}]}):
        assert class_play_catalog([owner, wrong], "2014")["featureInventory"][0]["source"] is None


def test_phb_cleric_exact_legacy_crosscheck_and_italian_rule_alias():
    owner = {**base("Chierico", "class", {}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 57},
    ]), "id": "test-cleric-owner"}
    row = {**base("Sacerdote Guerriero", "class_feature", {"livello": 1}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e.pdf", "source_role": "owner_PHB2014_original_Spanish_crosscheck", "sha256": "22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad", "source_text_scope": "heading_only", "physical_page_start": 119, "physical_page_end": 119},
    ]), "id": "ref_fc9f5c28f1cb40195d96156209582196", "parent_class": "Chierico", "parent_subclass": "Dominio Della Guerra", "level": 1}
    item = class_play_catalog([owner, row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 60 and item["canonicalName"] == "Sacerdote di Guerra"
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"] is None
    for wrong in ({**row, "level": 2}, {**row, "parent_subclass": "Dominio della Vita"}, {**row, "source_refs": [{**row["source_refs"][0], "sha256": "wrong"}]}):
        assert class_play_catalog([owner, wrong], "2014")["featureInventory"][0]["source"] is None


def test_phb_wizard_exact_spanish_legacy_portent_matches_italian_rule():
    owner = {**base("Mago", "class", {}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 82},
    ]), "id": "test-wizard-owner"}
    row = {**base("Presagio", "class_feature", {"livello": 2}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e.pdf", "source_role": "owner_Spanish_original_pdf_checked", "source_text_scope": "heading_only", "physical_page_start": 180, "physical_page_end": 180},
    ]), "id": "ref_1722bb7c754a7a72b511c46f552bc2eb", "parent_class": "Mago", "parent_subclass": "Scuola di Divinazione", "level": 2}
    item = class_play_catalog([owner, row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 86 and item["canonicalName"] == "Portento"
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"] is None
    for wrong in ({**row, "level": 3}, {**row, "parent_subclass": "Scuola di Ammaliamento"}, {**row, "source_refs": [{**row["source_refs"][0], "physical_page_end": 183}]}):
        assert class_play_catalog([owner, wrong], "2014")["featureInventory"][0]["source"] is None


def test_tasha_wizard_original_bladesinger_reference_is_not_scag_version():
    row = {**base("Canzone di Difesa", "class_feature", {"livello": 10}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "physical_page_start": 54, "source_text_scope": "heading_only"},
    ]), "id": "ref_b4eaf16b53e2ab3a3b106c7544a6063b", "parent_class": "Mago", "parent_subclass": "Canto della Lama", "level": 10}
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"]["page"] == 53
    assert class_play_catalog([{**row, "parent_subclass": "Cantore della Lama"}], "2014")["featureInventory"][0]["source"] is None


def test_scribes_exact_owner_subclass_record_recovers_existing_progression():
    row = {**base("Ordine degli Scribi", "subclass", {"privilegi_per_livello": {"2": ["Calamo Incantato"], "6": ["Mente Manifesta"]}}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "source_role": "owner_scan_original_visual_rules_audit", "source_text_scope": "headings_only", "physical_page_start": 54, "physical_page_end": 56},
    ]), "id": "ref_a70790055669c934020a1d435c5fdcd6", "parent_class": "Mago"}
    item = class_play_catalog([row], "2014")["subclasses"][0]
    assert item["name"] == "Ordine degli Scribi" and item["source"]["page"] == 53
    assert [r["level"] for r in item["progression"]] == [2, 6]
    assert not class_play_catalog([{**row, "id": "other"}], "2014")["subclasses"]


def test_phb_warlock_exact_legacy_thirsting_blade_identity_retains_canonical_invocation():
    owner = {**base("Warlock", "class", {}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 114},
    ]), "id": "test-warlock-owner"}
    row = {**base("Filo Assetato", "class_feature", {"livello": 5}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf", "page": 105, "language": "es"},
    ]), "id": "ref_7d2157c21b455e0195caa98528df9e4a", "parent_class": "Warlock", "level": 5}
    canonical = {**base("Lama Assetata", "class_feature", {"livello": 5}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 118},
    ]), "id": "ref_daaa1869f80b5b2091f2ad5d9000941e", "parent_class": "Warlock", "level": 5}
    result = class_play_catalog([owner, row, canonical], "2014")
    item = next(r for r in result["featureInventory"] if r["id"] == row["id"])
    assert item["source"]["page"] == 118 and item["canonicalName"] == "Lama Assetata"
    assert [r["id"] for r in result["invocations"] if r["key"] == "thirsting-blade"] == [canonical["id"]]
    result = class_play_catalog([owner, row], "2014")
    assert [r["name"] for r in result["invocations"] if r["key"] == "thirsting-blade"] == ["Lama Assetata"]
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"] is None


def test_phb_fighter_exact_legacy_second_wind_and_eldritch_knight_aliases():
    owner = {**base("Guerriero", "class", {}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 70},
    ]), "id": "test-fighter-owner"}
    row = {**base("Riprendere Fiato", "class_feature", {"livello": 1}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf", "page": 150, "language": "es"},
    ]), "id": "ref_15eef207e40d5d7f8a50880d16675167", "parent_class": "Guerriero", "level": 1}
    item = class_play_catalog([owner, row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 72 and item["canonicalName"] == "Recuperare Energie"
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"] is None


def test_tasha_artificer_original_flash_of_genius_and_armor_source():
    row = {**base("Lampo Di Genio", "class_feature", {"livello": 7}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf", "page": 14},
    ]), "id": "ref_a2852fbe25bf5b85a80d0206e0c1683a", "parent_class": "Artefice", "level": 7}
    item = class_play_catalog([row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 13 and item["source"]["physicalPage"] == 14
    assert class_play_catalog([{**row, "level": 6}], "2014")["featureInventory"][0]["source"] is None


def test_tasha_sorcerer_original_clockwork_feature_page_and_subclass_identity():
    row = {**base("Ripristino dell'Equilibrio", "class_feature", {"livello": 1}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "physical_page_start": 72, "source_text_scope": "heading_only"},
    ]), "id": "ref_221b75d1d913754f3695d4f9af68d2dd", "parent_class": "Stregone", "parent_subclass": "Anima Meccanica", "level": 1}
    item = class_play_catalog([row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 71 and item["source"]["physicalPage"] == 72
    assert class_play_catalog([{**row, "parent_subclass": "Mente Aberrante"}], "2014")["featureInventory"][0]["source"] is None


def test_tasha_warlock_exact_heading_only_genie_vessel_uses_verified_page_range():
    row = {**base("Recipiente del Genio", "class_feature", {"livello": 1}, [
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "physical_page_start": 77, "physical_page_end": 78, "source_text_scope": "heading_only"},
    ]), "id": "ref_902523567c87030f0af344737d9414ac", "parent_class": "Warlock", "parent_subclass": "Il Genio", "level": 1}
    item = class_play_catalog([row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 76 and item["source"]["physicalPage"] == 77
    assert class_play_catalog([{**row, "level": 2}], "2014")["featureInventory"][0]["source"] is None


def test_exact_legacy_phb_feat_alias_uses_existing_canonical_identity_only():
    old = {**base("Sanatore", "feat", {}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e_1787286581630.pdf", "page": 346, "language": "es"},
    ]), "id": "ref_f1e7a5f2c75356e39eb0a014a319b092"}
    canonical = {**base("Guaritore", "feat", {}, [
        {"filename": "Manuale_del_giocatore__1787259882002.pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 167},
    ]), "id": "ref_976e9c8c24b853fbb26bf611034b9471"}
    result = class_play_catalog([old, canonical], "2014")
    assert [r["id"] for r in result["featInventory"]] == [canonical["id"]]
    assert [r["id"] for r in result["feats"]] == [canonical["id"]]
    assert class_play_catalog([old], "2014")["featInventory"][0]["source"] is None
    wrong = {**old, "source_refs": [{**old["source_refs"][0], "page": 345}]}
    assert [r["id"] for r in class_play_catalog([wrong, canonical], "2014")["featInventory"]] == [old["id"], canonical["id"]]


def test_svirfneblin_feat_exact_italian_cross_publication_source():
    row = {**base("Magia degli Svirfneblin", "feat", {}, [
        {"filename": "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf", "page": 115, "source_role": "SCAG_2015_feat_cross_publication_link", "logical_source_id": "scag_2015_it", "original_english_title": "Svirfneblin Magic"},
    ]), "id": "ref_2f501a607edcbd4294910a57a54383ec"}
    result = class_play_catalog([row], "2014")
    item = result["featInventory"][0]
    assert result["feats"][0]["id"] == row["id"]
    assert item["source"]["page"] == 115 and item["source"]["physicalPage"] == 117
    assert class_play_catalog([{**row, "id": "unknown"}], "2014")["featInventory"][0]["source"] is None


def test_phb_remaining_monk_legacy_record_source_verified():
    owner = {**base("Monaco", "class", {}, [
        {"filename": "Manuale del giocatore .pdf", "logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "page": 90},
    ]), "id": "test-monk-owner"}
    row = {**base("Mantello d'Ombra", "class_feature", {"livello": 11}, [
        {"filename": "731764731-D-D-Manual-Del-Jugador-5e.pdf", "source_role": "Spanish_2014_original_PHB_source_checked", "sha256": "22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad", "source_text_scope": "heading_only", "physical_page_start": 199, "physical_page_end": 199},
    ]), "id": "ref_5d6549e688182b2447c9adac64a49214", "parent_class": "Monaco", "parent_subclass": "Via dell'Ombra", "level": 11}
    item = class_play_catalog([owner, row], "2014")["featureInventory"][0]
    assert item["source"]["page"] == 93 and item["canonicalName"] == "Manto di Ombre"
    assert class_play_catalog([row], "2014")["featureInventory"][0]["source"] is None


def test_wildemount_exact_subclass_and_feature_printed_pages():
    subclass = {**base("Cavaliere dell'Eco", "subclass", {"privilegi_per_livello": {"3": ["Manifestare Eco"]}}, [
        {"filename": "469650052-Explorer-s-Guide-to-Wildemount-pdf.pdf", "sha256": "15b34ddd1b33832fe2169821974d3a8d2de8470679ec49225e7e8669f029ce76", "source_role": "primary_private_original_full_subclass_section", "physical_page_start": 184, "physical_page_end": 185},
    ]), "id": "ref_c3274b30b92ca3756191a4c75bcf35bb", "parent_class": "Guerriero"}
    row = {**base("Manifestare Eco", "class_feature", {"livello": 3}, [
        {"filename": "469650052-Explorer-s-Guide-to-Wildemount-pdf.pdf", "source_role": "original_owner_english_pdf_text_verified", "source_text_scope": "heading_only", "physical_page_start": 184, "physical_page_end": 184},
    ]), "id": "ref_f9691111dffaf537fc0621d63a105642", "parent_class": "Guerriero", "parent_subclass": "Cavaliere dell'Eco", "level": 3}
    result = class_play_catalog([subclass, row], "2014")
    assert result["subclasses"][0]["source"]["page"] == 183
    assert result["featureInventory"][0]["source"]["page"] == 183
    assert class_play_catalog([{**row, "level": 4}], "2014")["featureInventory"][0]["source"] is None


def test_recovered_arcana_crown_oathbreaker_spell_tables_use_exact_owner_sources():
    scag = "513231762-Guida-Degli-Avventurieri-Alla-Costa-Della-Spada-D-D.pdf"
    dmg = "724962906-D-D-5e-Manuale-Del-Dungeon-Master.pdf"
    rows = []
    for rid, title, parent, sub, level, filename, page, role in (
        ("ref_0d74c859e1078d82030e3c55e60d4415", "Incantesimi del Dominio dell'Arcano", "Chierico", "Dominio dell'Arcano", 1, scag, 127, "original_owner_pdf_visual_verified"),
        ("ref_9254d7e221e8d665452c188712b23908", "Incantesimi del Giuramento della Corona", "Paladino", "Giuramento della Corona", 3, scag, 139, "original_owner_pdf_visual_verified"),
        ("ref_39214d897a2d4f137fb86f83c1a73dd8", "Incantesimi da Apostata", "Paladino", "Paladino Apostata", 3, dmg, 97, "owner_original_Italian_pdf_image_review"),
    ):
        rows.append({**base(title, "class_feature", {"livello": level}, [
            {"filename": filename, "source_role": role, "source_text_scope": "heading_only",
             "sha256": "a0fabb873bc91ad528f542400c4764b03d82ffa3f3b497491b240570d3ef2dc2" if filename == scag else "d22dc45050343159e447ce8bfc02035d536094ee3f29e12593bc76471e369719",
             "physical_page_start": page, "physical_page_end": page},
        ]), "id": rid, "parent_class": parent, "parent_subclass": sub, "level": level})
    result = class_play_catalog(rows, "2014")["spellAccess"]
    assert len(result) == 30
    assert all(r["mode"] == "prepared" and r["tableKind"] == "reviewedFeature" for r in result)
    assert {(r["name"], r["classLevel"], r["spellLevel"]) for r in result} >= {
        ("Dardo Incantato", 1, 1), ("Legame Planare", 9, 5),
        ("Guardiani Spirituali", 9, 3), ("Costrizione", 17, 5),
        ("Intimorire Infernale", 3, 1), ("Dominare Persone", 17, 5),
    }
    assert not class_play_catalog([{**rows[0], "id": "unverified-duplicate"}], "2014")["spellAccess"]


def test_primal_awareness_projection_requires_exact_owner_table_and_does_not_create_base_membership():
    from class_play_catalog import primal_awareness_spell_cards, base_spell_access
    row = {**base("Consapevolezza Primitiva", "class_feature", {"classe": "Esploratore", "livello": 3}, [
        {"page": 66, "filename": "Calderone-Omnicomprensivo-di-TASHA_1787259976040.pdf"},
        {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "source_role": "original_pdf_visual_editorial_summary",
         "physical_sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e", "logical_source_id": "tce_2020_it", "physical_page_start": 66, "physical_page_end": 66},
    ]), "id": "ref_3d09d2100c994441a790833d6272f973", "parent_class": "Esploratore", "level": "3", "translation_status": "not_required", "source_language": "it"}
    beast = base("Percezione Delle Bestie", "spell", {"livello": 2, "tempo_lancio": "1 azione", "durata": "Concentrazione, fino a 1 ora", "scuola": "Divinazione"},
                 [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it", "page": 261}])
    other = {**beast, "id": "invalid", "name": "Incantesimo estraneo"}
    assert base_spell_access([beast], "2014") == []
    cards = primal_awareness_spell_cards([beast, other], [], [row], "2014")
    assert [c["name"] for c in cards] == [beast["name"]]
    assert primal_awareness_spell_cards([beast], cards, [row], "2014") == []
    assert primal_awareness_spell_cards([beast], [], [{**row, "id": "impostore"}], "2014") == []
    assert primal_awareness_spell_cards([beast], [], [row], "2024") == []


def test_wood_elf_and_drow_magic_project_from_verified_xanathar_2014():
    rows = [base(name, "feat", {}, [{"filename": "Guida Onnicomprensiva di Xanathar.pdf", "logical_source_id": "xanathar_2017_it", "ruleset": "2014", "source_status": "active", "page": 75}]) for name in ("Magia Degli Elfi Dei Boschi", "Alta Magia Drow")]
    result = class_play_catalog(rows, "2014")
    assert {r["name"] for r in result["feats"]} == {r["name"] for r in rows}


def test_verified_phb_longstrider_projects_actual_creature_target_and_upcast_rule():
    row = base("Passo Veloce", "spell", {"livello": "1", "durata": "1 ora", "tempo_lancio": "1 azione", "concentrazione": False, "gittata": "Contatto", "scuola": "Trasmutazione"}, [{"source_title": "Manuale del Giocatore", "ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it", "page": 260}])
    cards = subclass_spell_cards([row], [{"name": "Passo Veloce", "spellLevel": 1}], "2014")
    assert cards[0]["attributes"]["bersagli_massimi"] == 1
    assert cards[0]["attributes"]["bersagli_solo_creature"] is True
    assert cards[0]["attributes"]["bersagli_aumento_slot"] is True


def test_verified_phb_support_cantrips_project_single_creature_rule():
    for name, school, page in (("Guida", "Divinazione", 240), ("Resistenza", "Abiurazione", 270)):
        row = base(name, "spell", {"livello": "0", "durata": "Concentrazione, fino a 1 minuto", "tempo_lancio": "1 azione", "concentrazione": True, "gittata": "Contatto", "scuola": school}, [{"source_title": "Manuale del Giocatore", "ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it", "page": page}])
        card = subclass_spell_cards([row], [{"name": name, "spellLevel": 0}], "2014")[0]
        assert card["attributes"]["bersagli_massimi"] == 1
        assert card["attributes"]["bersagli_solo_creature"] is True
        assert card["attributes"]["bersagli_aumento_slot"] is False

def test_owner_reviewed_tasha_optional_lists_use_exact_visual_source_and_actual_spell_records():
    from class_play_catalog import base_spell_access, optional_spell_membership, _REVIEWED_TASHA_OPTIONAL_LISTS, _TASHA_OPTIONAL_SOURCE_SHA

    def table(row_id, record):
        title, parent, _, unlock, first, last, _ = record
        row = base(title, "class_feature", {"classe": parent, "tipo_contenuto": "class_feature_spell_list"}, [{
            "logical_source_id": "tce_2020_it", "source_role": "original_pdf_visual_editorial_summary",
            "physical_sha256": _TASHA_OPTIONAL_SOURCE_SHA, "physical_page_start": first, "physical_page_end": last,
        }])
        return {**row, "id": row_id, "parent_class": parent, "parent_subclass": "", "level": unlock}

    tables = [table(i, t) for i, t in _REVIEWED_TASHA_OPTIONAL_LISTS.items()]
    result = optional_spell_membership(tables, "2014")
    assert result[("comando", 1)] == {"bard"}
    assert result[("lama del disastro", 9)] == {"wizard", "sorcerer", "warlock"}
    assert result[("rinascita", 3)] == {"ranger"}
    assert result[("unto", 1)] == {"sorcerer"}
    assert result[("parlare con i morti", 3)] == {"wizard"}
    assert ("comando", 2) not in result
    assert optional_spell_membership([{**tables[0], "review_status": "needs_review"}], "2014") == {}
    assert optional_spell_membership([{**tables[0], "source_refs": [{**tables[0]["source_refs"][0], "physical_sha256": "unverified"}]}], "2014") == {}
    assert optional_spell_membership([{**tables[0], "level": 2}], "2014") == {}
    assert optional_spell_membership(tables, "2024") == {}
    actual = [base("Comando", "spell", {"livello": 1}), base("Rinascita", "spell", {"livello": 3}), base("Unto", "spell", {"livello": 1})]
    rows = {r["name"]: r for r in base_spell_access(actual, "2014", optional_tables=tables)}
    assert "bard" in rows["Comando"]["optionalClasses"] and "bard" not in rows["Comando"]["classes"]
    assert "ranger" in rows["Rinascita"]["optionalClasses"] and "ranger" not in rows["Rinascita"]["classes"]
    assert "sorcerer" in rows["Unto"]["optionalClasses"] and "sorcerer" not in rows["Unto"]["classes"]
    assert len(rows) == 3  # Source list alone does not invent a spell card.


def test_reviewed_tasha_spell_identity_requires_exact_id_level_page_hash_and_remains_optional():
    from class_play_catalog import base_spell_access, _source, _TASHA_OPTIONAL_SOURCE_SHA, _REVIEWED_TASHA_OPTIONAL_SPELLS
    spell_id = "ref_511ef4d0fbcbce30286f10dc43fc3625"
    name, level, first, last, role = _REVIEWED_TASHA_OPTIONAL_SPELLS[spell_id]
    ref = {"logical_source_id": "tce_2020_it", "source_role": role, "physical_sha256": _TASHA_OPTIONAL_SOURCE_SHA, "physical_page_start": first, "physical_page_end": last}
    spell = {**base(name, "spell", {"livello": level}, [ref]), "id": spell_id}
    assert _source(spell, "2014")["physicalPage"] == 114
    assert _source({**spell, "id": "unknown"}, "2014") is None
    assert _source({**spell, "attributes": {"livello": 1}}, "2014") is None
    assert _source({**spell, "source_refs": [{**ref, "physical_sha256": "unverified"}]}, "2014") is None
    assert _source(spell, "2024") is None
    t = {**base("Incantesimi Del Mago Aggiuntivi", "class_feature", {"classe": "Mago", "tipo_contenuto": "class_feature_spell_list"}, [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_verified", "physical_sha256": _TASHA_OPTIONAL_SOURCE_SHA, "physical_page_start": 53, "physical_page_end": 53}]), "id": "ref_8e677d158e1a5c2984953c3d712169c0", "parent_class": "Mago", "level": 1}
    rows = base_spell_access([spell], "2014", optional_tables=[t]);assert rows[0]["name"] == name and rows[0]["optionalClasses"] == ["wizard"] and "wizard" not in rows[0]["classes"]


def test_exact_tasha_patron_and_armorer_tables_have_distinct_tiers_and_modes():
    from class_play_catalog import _TASHA_OPTIONAL_SOURCE_SHA

    def table(rid, name, parent, sub, level, physical, armorer=False):
        ref = {"filename": "Calderone-Omnicomprensivo-di-TASHA.pdf", "physical_page_start": physical, "physical_page_end": physical, "source_text_scope": "heading_only"}
        if armorer:
            ref.update(sha256=_TASHA_OPTIONAL_SOURCE_SHA, source_role="original_Italian_owner_pdf_verified")
        return {**base(name, "class_feature", {"livello": level}, [ref]), "id": rid, "parent_class": parent, "parent_subclass": sub, "level": level}

    genie = table("ref_cff64df99ba433e4b7e52fc730e79f78", "Lista ampliata degli incantesimi del Genio", "Warlock", "Il Genio", 1, 77)
    fathomless = table("ref_c0aa68f6382bb1131ec39000fd88600e", "Incantesimi aggiuntivi dell'Insondabile", "Warlock", "L'Insondabile", 1, 79)
    armorer = table("ref_2d56b69c9dbc4b9e5ee325633eadeab8", "Incantesimi dell'Armaiolo", "Artefice", "Armaiolo", 3, 16, True)
    result = class_play_catalog([genie, fathomless, armorer], "2014")["spellAccess"]
    assert len(result) == 46
    g = [r for r in result if r["id"] == genie["id"]]
    assert len(g) == 26 and all(r["mode"] == "expanded" and r["source"]["physicalPage"] == 78 for r in g)
    assert {(r["spellLevel"], r["classLevel"]) for r in g} == {(1,1),(2,3),(3,5),(4,7),(5,9),(9,17)}
    assert next(r for r in g if r["name"] == "Palla di Fuoco")["patronKind"] == "efreeti"
    assert "patronKind" not in next(r for r in g if r["name"] == "Desiderio")
    f = [r for r in result if r["id"] == fathomless["id"]]
    assert len(f) == 10 and all(r["mode"] == "expanded" for r in f)
    assert next(r for r in f if r["name"] == "Evoca Elementale")["spellVariant"] == "water-elemental"
    assert next(r for r in f if r["name"] == "Mano di Bigby")["spellVariant"] == "tentacle-appearance"
    a = [r for r in result if r["id"] == armorer["id"]]
    assert len(a) == 10 and all(r["mode"] == "prepared" for r in a)
    assert {(r["spellLevel"], r["classLevel"]) for r in a} == {(1,3),(2,5),(3,9),(4,13),(5,17)}
    for wrong in ({**genie,"level":2}, {**fathomless,"parent_subclass":"Il Genio"}, {**armorer,"source_refs":[{**armorer["source_refs"][0],"sha256":"bad"}]}):
        assert class_play_catalog([wrong], "2014")["spellAccess"] == []
    assert class_play_catalog([genie, fathomless, armorer], "2024")["spellAccess"] == []


def test_original_undead_and_undying_patron_tables_have_separate_verified_choices():
    from class_play_catalog import _UNDEAD_UNDYING_TABLES

    def table(rid, entry):
        n, sub, _, filename, sha, physical, _, role, _ = entry
        ref = {"filename": filename, "source_role": role, "source_text_scope": "heading_only", "physical_page_start": physical, "physical_page_end": physical}
        if sub == "l imperituro": ref["sha256"] = sha
        else: ref["logical_source_id"] = "vrgr_2021_it"
        return {**base(n, "class_feature", {"livello": 1}, [ref]), "id": rid, "parent_class": "Warlock", "parent_subclass": sub, "level": 1}

    records = [table(i, e) for i, e in _UNDEAD_UNDYING_TABLES.items()]
    result = class_play_catalog(records, "2014")["spellAccess"]
    assert len(result) == 20 and all(r["mode"] == "expanded" for r in result)
    assert {r["subclass"] for r in result if r["name"] == "Vita Falsata"} == {"il non morto", "l imperituro"}
    assert {r["subclass"] for r in result if r["name"] == "Destriero Fantomatico"} == {"il non morto"}
    assert {r["subclass"] for r in result if r["name"] == "Conoscenza delle Leggende"} == {"l imperituro"}
    assert {(r["spellLevel"],r["classLevel"]) for r in result} == {(1,1),(2,3),(3,5),(4,7),(5,9)}
    for r in records:
        assert class_play_catalog([{**r,"level":2}], "2014")["spellAccess"] == []
        assert class_play_catalog([{**r,"source_refs":[{**r['source_refs'][0],"physical_page_start":1}]}], "2014")["spellAccess"] == []
    assert class_play_catalog(records,"2024")["spellAccess"] == []


def test_missing_original_phb_domain_and_archfey_tables_require_matching_owner_record():
    active = {"filename":"Manuale del Giocatore (1).pdf","source_status":"active","ruleset":"2014","logical_source_id":"phb_2014_it","page":59,"role":"visual_catalog"}
    cleric = base("Chierico","class",{},[active])
    warlock = base("Warlock","class",{},[{**active,"page":113}])
    knowledge = {**base("Dominio Della Conoscenza","subclass",{},[active]),"id":"ref_a42517131288c8edbb4becdb5598d483","parent_class":"Chierico"}
    def legacy(rid, n, p, sub, page):
        ref = {"filename":"731764731-D-D-Manual-Del-Jugador-5e.pdf","sha256":"22987ea29717120c7b3ec4650017faa9fb0c0e9e7542be1357eda6b780ae71ad","source_role":"owner_PHB2014_original_Spanish_crosscheck","source_text_scope":"heading_only","physical_page_start":page,"physical_page_end":page}
        return {**base(n,"class_feature",{"livello":1},[ref]),"id":rid,"parent_class":p,"parent_subclass":sub,"level":1}
    tempest = legacy("ref_1bcc2c540f5d175c3d59acf47e0763db","Incantesimi del Dominio della Tempesta","Chierico","Dominio Della Tempesta",122)
    fey = legacy("ref_b3b13b6011aacec55bc8bdb2168a14cd","Lista Ampliata degli Incantesimi del Signore Fatato","Warlock","Il Signore Fatato",102)
    result = class_play_catalog([cleric,warlock,knowledge,tempest,fey],"2014")["spellAccess"]
    assert len(result) == 30
    assert len([r for r in result if r['mode']=='prepared']) == 20
    assert len([r for r in result if r['mode']=='expanded']) == 10
    assert next(r for r in result if r['name']=='Onda Distruttiva')['classLevel'] == 9
    assert next(r for r in result if r['name']=='Identificare')['classLevel'] == 1
    assert next(r for r in result if r['name']=='Sembrare')['classLevel'] == 9
    assert class_play_catalog([tempest,fey],"2014")["spellAccess"] == []
    assert class_play_catalog([{**knowledge,'id':'wrong'}],"2014")["spellAccess"] == []


def test_advance_feat_whitelist_matches_frontend_and_preserves_source_gate():
    import json
    import re
    from pathlib import Path
    from class_play_catalog import ADVANCE_FEAT_NAMES

    frontend = Path(__file__).resolve().parents[2] / "frontend/src/lib/abilityAdvance.js"
    supported = json.loads(re.search(r"const supportedFeats\s*=\s*(\{[^\n]+?\});", frontend.read_text()).group(1))
    assert ADVANCE_FEAT_NAMES == set(supported)
    names = ["Rudimenti da Artefice", "Fortuna Generosa", "Fiamme di Flegesto", "Pelle di Drago", "Furia Orchesca", "Scomparire", "Teletrasporto Fatato"]
    records = [base(name, "feat", {}) for name in names]
    records += [{**base("Artificer Initiate", "feat", {}), "review_status": "needs_review"},
                {**base("Dragon Hide", "feat", {}), "source_refs": []}]
    assert {row["name"] for row in class_play_catalog(records, "2014")["feats"]} == set(names)
    assert not class_play_catalog(records, "2024")["feats"]


def test_artificer_spell_tables_available_to_non_artificer_feat_selection(monkeypatch):
    import asyncio
    from types import SimpleNamespace
    from fastapi import Response
    from routers import library

    calls = []
    ref = [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_visual_section_verified", "physical_page_start": 13}]
    table = base("Trucchetti (Livello 0)", "other", {"classe": "Artefice", "tipo_contenuto": "spell_list"}, ref)
    spell = base("Guida", "spell", {"livello": 0})
    async def read(user_id, **kwargs):
        calls.append((user_id, kwargs))
        if kwargs["reference_types"] == {"other"} and "trucchetti livello 0" in kwargs["normalized_names"]:
            return [table]
        if kwargs["reference_types"] == {"spell"}:
            return [spell]
        return []

    monkeypatch.setattr(library, "private_reference_records", read)
    response = Response()
    result = asyncio.run(library.read_only_class_play_catalog(response, edition="2014", demo=False, artificer=False, user=SimpleNamespace(user_id="owner-test"), db=None))
    assert all(owner == "owner-test" for owner, _ in calls)
    assert any("artificer" in r["classes"] for r in result["baseSpellAccess"] if r["name"] == "Guida")
    assert not any(args["reference_types"] == {"class_feature", "other"} for _, args in calls)
    assert response.headers["Cache-Control"] == "private, no-store"


def test_rune_carver_spell_cards_do_not_expand_class_lists(monkeypatch):
    import asyncio
    from types import SimpleNamespace
    from fastapi import Response
    from routers import library
    feat = base("Forgiarune", "feat", {})
    spell = base("Globo Cromatico", "spell", {"livello": 1, "tempo_lancio": "1 azione", "durata": "Istantanea"})
    other = base("Incantesimo sconosciuto", "spell", {"livello": 1, "tempo_lancio": "1 azione", "durata": "Istantanea"})

    async def read(user_id, **kwargs):
        assert user_id == "owner-test"
        if kwargs["reference_types"] == {"feat", "class_feature"}:
            return [feat]
        if kwargs["reference_types"] == {"spell"}:
            return [spell, other]
        return []

    monkeypatch.setattr(library, "private_reference_records", read)
    result = asyncio.run(library.read_only_class_play_catalog(Response(), edition="2014", demo=False, artificer=False, user=SimpleNamespace(user_id="owner-test"), db=None))
    assert [r["name"] for r in result["runeCarverSpells"]] == ["Globo Cromatico"]
    assert not any(r["name"] == "Globo Cromatico" for r in result["baseSpellAccess"])
    assert not any(r["name"] == "Incantesimo sconosciuto" for r in result["runeCarverSpells"])


def test_tabletop_combat_feats_and_verified_game_weapon_flags():
    feats = [base("Maestria dei Veleni", "feat", {}), base("Pistolero", "feat", {})]
    refs = [{"logical_source_id": "dmg_2014_it", "source_role": "owner_original_pdf_visual_verified", "physical_sha256": "d22dc45050343159e447ce8bfc02035d536094ee3f29e12593bc76471e369719", "physical_page_start": 268, "physical_page_end": 268}]
    game_weapon = {**base("Moschetto", "weapon", {"categoria_arma": "guerra_distanza", "proprieta": "Munizioni, Ricarica", "tipo_danno": "perforanti"}, refs), "id": "ref_ed16b486cce75fcfbc531c872cab97ad"}
    unrelated = {**game_weapon, "id": "unrelated", "name": "Altra arma", "source_refs": base("x", "weapon", {})["source_refs"]}
    cat = class_play_catalog([*feats, game_weapon, unrelated], "2014")
    assert {r["name"] for r in cat["feats"]} == {"Maestria dei Veleni", "Pistolero"}
    found = {r["id"]: r for r in cat["weapons"]}
    assert found[game_weapon["id"]]["firearm"] and found[game_weapon["id"]]["loading"]
    assert found[game_weapon["id"]]["damageType"] == "perforante"
    assert "firearm" not in found[unrelated["id"]]


def test_independent_spell_feat_grants_do_not_require_rune_carver(monkeypatch):
    import asyncio
    from types import SimpleNamespace
    from fastapi import Response
    from routers import library

    feats = [base("Cartomante", "feat", {}), base("Iniziato di Strixhaven", "feat", {})]
    spells = [base("Prestidigitazione", "spell", {"livello": 0, "tempo_lancio": "1 azione", "durata": "1 ora"})]
    calls = []

    async def read(user_id, **kwargs):
        assert user_id == "owner-test"
        calls.append(kwargs)
        return feats if kwargs.get("reference_types") == {"feat", "class_feature"} else spells if kwargs.get("reference_types") == {"spell"} else []

    monkeypatch.setattr(library, "private_reference_records", read)
    result = asyncio.run(library.read_only_class_play_catalog(Response(), edition="2014", user=SimpleNamespace(user_id="owner-test"), db=None))
    assert {r["name"] for r in result["remainingMagicSpells"]} == {"Prestidigitazione"}
    assert "strixhavenFeatSpells" in result
    assert "runeCarverSpells" not in result and "strixhavenMascots" not in result
    assert not any(c.get("reference_types") == {"monster"} for c in calls)


def test_phb_owner_full_spell_index_matches_srd_positive_subset_and_same_name_tiers():
    from phb_2014_class_spell_lists import PHB_CLASS_SPELL_LISTS
    from srd_2014_spell_classes import SRD_SPELL_CLASSES
    from reference_library import normalize_reference_name as norm
    counts = {"bard":120,"cleric":106,"druid":110,"wizard":215,"paladin":45,"ranger":46,"sorcerer":129,"warlock":74}
    entries = {(norm(name), tier, cls) for cls, tiers in PHB_CLASS_SPELL_LISTS.items() for tier, names in tiers.items() for name in names}
    assert len(entries) == 845
    assert len({(n, tier) for n, tier, _ in entries}) == 361
    assert {cls:sum(len(v) for v in tiers.values()) for cls,tiers in PHB_CLASS_SPELL_LISTS.items()} == counts
    assert {(name,tier,cls) for (name,tier),classes in SRD_SPELL_CLASSES.items() for cls in classes} <= entries
    assert ("evoca celestiale",7,"cleric") in entries
    assert ("evoca celestiale",5,"cleric") not in entries
    assert ("evoca folletto",6,"druid") in entries
    assert ("evoca folletto",3,"druid") not in entries


def test_source_gated_phb_and_missing_tasha_optional_tables_exact_class_and_level():
    from class_play_catalog import base_spell_access, optional_spell_membership, _REVIEWED_TASHA_OPTIONAL_LISTS, _TASHA_OPTIONAL_SOURCE_SHA
    source = {"logical_source_id":"phb_2014_it","ruleset":"2014","source_status":"active","page":85,"source_title":"Manuale del Giocatore"}
    def cls(name):
        return {"id":"class-"+name,"name":name,"reference_type":"class","review_status":"verified","source_refs":[source],"attributes":{}}
    def spell(name,tier,classes=()):
        return {"id":name+str(tier),"name":name,"reference_type":"spell","review_status":"verified","source_refs":[source],
                "attributes":{"livello":tier,"classi":list(classes),"tempo_lancio":"1 azione","durata":"Istantanea"}}
    anchor_id="ref_da74ddabf2914a6e9091e69e33c4c3dd"
    title,parent,_,unlock,first,last,_ = _REVIEWED_TASHA_OPTIONAL_LISTS[anchor_id]
    anchor={"id":anchor_id,"name":title,"parent_class":parent,"level":str(unlock),"reference_type":"class_feature","review_status":"verified","attributes":{"classe":parent,"tipo_contenuto":"class_feature_spell_list"},"source_refs":[{"logical_source_id":"tce_2020_it","physical_sha256":_TASHA_OPTIONAL_SOURCE_SHA,"physical_page_start":first,"physical_page_end":last,"source_role":"original_pdf_full_page_visual_verified"}]}
    classes=[cls(n) for n in ("Bardo","Chierico","Druido","Paladino")]
    spells=[spell("Amicizia",0),spell("Aura di Vitalità",3,("Chierico","Druido")),spell("Aura di Purezza",4),spell("Preghiera di Guarigione",2),spell("Evoca Celestiale",7),spell("Evoca Celestiale",5)]
    out=base_spell_access(spells,"2014",optional_tables=[anchor],class_records=classes)
    by={(r["name"],r["spellLevel"]):r for r in out}
    assert by["Amicizia",0]["classes"] == ["bard"]
    assert by["Aura di Vitalità",3]["classes"] == ["paladin"]
    assert by["Aura di Vitalità",3]["optionalClasses"] == ["cleric","druid"]
    assert by["Aura di Purezza",4]["classes"] == ["paladin"]
    assert by["Aura di Purezza",4]["optionalClasses"] == ["cleric"]
    assert by["Preghiera di Guarigione",2]["classes"] == ["cleric"]
    assert by["Preghiera di Guarigione",2]["optionalClasses"] == ["paladin"]
    assert by["Evoca Celestiale",7]["classes"] == ["cleric"]
    assert "optionalClasses" not in by["Evoca Celestiale",7]
    assert by["Evoca Celestiale",5]["classes"] == []
    assert by["Evoca Celestiale",5]["optionalClasses"] == ["cleric","paladin"]
    assert by["Evoca Celestiale",5]["optionalIndexed"] is True
    assert not optional_spell_membership([anchor],"2014").get(("aura di vitalita",3))
    assert not optional_spell_membership([{**anchor,"review_status":"needs_review"}],"2014",classes)
    assert not optional_spell_membership([anchor],"2024",classes)
    wrong=[{**classes[0],"source_refs":[{**source,"source_text_scope":"heading_only"}]}]
    assert not base_spell_access([spell("Amicizia",0)],"2014",class_records=wrong)


def test_list_coverage_never_claims_missing_or_incomplete_spell_mechanics():
    from class_play_catalog import class_spell_list_coverage, base_spell_access
    source={"logical_source_id":"phb_2014_it","ruleset":"2014","source_status":"active","page":54,"source_title":"Manuale del Giocatore"}
    klass={"id":"b","name":"Bardo","reference_type":"class","review_status":"verified","source_refs":[source],"attributes":{}}
    spell={"id":"a","name":"Amicizia","reference_type":"spell","review_status":"verified","source_refs":[source],"attributes":{"livello":0}}
    access=base_spell_access([spell],"2014",class_records=[klass])
    result=class_spell_list_coverage([klass],[],access,[spell],"2014")[0]
    assert result["expected"]==120 and result["available"]==0 and not result["complete"]
    assert {"name":"Amicizia","spellLevel":0,"reason":"mechanics"} in result["missing"]
    result=class_spell_list_coverage([klass],[],access,[{**spell,"attributes":{"livello":0,"tempo_lancio":"1 azione","durata":"1 minuto"}}],"2014")[0]
    assert result["available"]==1 and not result["complete"]


def test_exact_great_old_one_phb_table_alias_resolves_existing_canonical_spell_only():
    from class_play_catalog import _spell_access
    source = {"title": "Manuale del Giocatore", "page": 117, "edition": "2014"}
    row = {**base("Lista Ampliata degli Incantesimi", "class_feature", {"incantesimi_ampliati_per_livello": {"2": ["Individuazione dei Pensieri", "Forza Fantasmagorica"]}}), "id": "ref_403911b5e4a37fb61f9b15aae74f3c3e", "parent_class": "Warlock", "parent_subclass": "Il Grande Antico"}
    access = _spell_access(row, source)
    assert [(x["name"], x["classLevel"], x["spellLevel"], x["mode"]) for x in access] == [("Individuazione dei Pensieri", 3, 2, "expanded"), ("Allucinazione di Forza", 3, 2, "expanded")]
    for wrong, src in (({**row, "id": "wrong"}, source), ({**row, "parent_subclass": "Il Signore Fatato"}, source), (row, {**source, "page": 118})):
        assert _spell_access(wrong, src)[1]["name"] == "Forza Fantasmagorica"


def test_tasha_tactical_assessment_reference_only_recovers_exact_missing_seventh_maneuver():
    expected = {
        "ref_547eee2bced95f538acd2e8a1411cfd0": "Imboscata",
        "ref_59812715028255cab323d5b78015b9e0": "Scambio",
        "ref_1041479655b053aca7c7227194fd16d7": "Preparazione",
        "ref_78d08557ed1b57f4af45c5c4018dd941": "Lancio Rapido",
        "ref_7ba271f5cfac5556b68680da460974b1": "Colpo Afferrante",
        "ref_c7768b9b6a945a01bb2ae21d6dab95a5": "Presenza Imponente",
    }
    refs = [{"logical_source_id": "tce_2020_it", "source_role": "owner_original_pdf_visual_verified", "page": 43}]
    def maneuver(rid, name):
        return {**base(name, "class_feature", {"livello": 3}, refs), "id": rid,
                "parent_class": "Guerriero", "parent_subclass": "Maestro di Battaglia"}
    rows = [maneuver(k, n) for k, n in expected.items()]
    inventory = class_play_catalog(rows, "2014")["featureInventory"]
    recovered = [r for r in inventory if r["name"] == "Valutazione Tattica"]
    assert recovered == [{"id": "manual-rule:tce_2020_it:tactical-assessment", "name": "Valutazione Tattica",
                          "parent": "Guerriero", "subclass": "Maestro di Battaglia", "level": 3, "referenceOnly": True,
                          "source": {"title": "Calderone Omnicomprensivo di Tasha", "page": 43, "physicalPage": 44,
                                     "edition": "2014", "verification": "owner_rule_visual_20270101"}}]
    original = maneuver("actual-tactical", "Valutazione Tattica")
    assert [r["id"] for r in class_play_catalog(rows + [original], "2014")["featureInventory"] if r["name"] == "Valutazione Tattica"] == ["actual-tactical"]
    for invalid in [rows[:-1], [*rows[:-1], {**rows[-1], "review_status": "needs_review"}],
                    [*rows[:-1], {**rows[-1], "parent_subclass": "Campione"}],
                    [*rows[:-1], {**rows[-1], "source_refs": [{**refs[0], "page": 44}]}]]:
        assert not any(r.get("referenceOnly") for r in class_play_catalog(invalid, "2014")["featureInventory"])
    assert not any(r.get("referenceOnly") for r in class_play_catalog(rows, "2024")["featureInventory"])


def test_exact_battle_master_two_dice_tiers_recover_owner_phb_page_74_read_only():
    refs = [{"logical_source_id": "phb_2014_it", "ruleset": "2014", "source_status": "active", "source_title": "Manuale del Giocatore"}]
    fighter = base("Guerriero", "class", {}, [{**refs[0], "page": 72}])
    def feature(rid, die, level):
        return {**base(f"Superiorità in Combattimento Migliorata ({die})", "class_feature", {"livello": level}, refs),
                "id": rid, "parent_class": "Guerriero", "parent_subclass": "Maestro di Battaglia"}
    rows = [feature("ref_65b858a91158664ef13ad9041ef111b6", "d10", 10), feature("ref_1be904840c8896979878912b0c42fcf1", "d12", 18)]
    result = class_play_catalog([fighter, *rows], "2014")["featureInventory"]
    assert [r["source"]["page"] for r in result] == [74, 74]
    assert all(r["source"]["verification"] == "owner_rule_visual_20270101" for r in result)
    for wrong in [{**rows[0], "id": "unrelated"}, {**rows[0], "parent_subclass": "Campione"}, {**rows[0], "level": 9}, {**rows[0], "source_refs": [{**refs[0], "page": 72}]}]:
        assert class_play_catalog([fighter, wrong], "2014")["featureInventory"][0]["source"].get("verification") != "owner_rule_visual_20270101"
    assert class_play_catalog(rows, "2014")["featureInventory"][0]["source"].get("verification") != "owner_rule_visual_20270101"
    assert all(r["source"] is None for r in class_play_catalog([fighter, *rows], "2024")["featureInventory"])


def test_absorb_elements_original_xanathar_mechanics_and_class_lists_win_over_ranger_extract():
    from class_play_catalog import base_spell_access
    src = {"logical_source_id": "xgte_2017_it", "ruleset": "2014", "source_status": "active", "page": 151,
           "source_title": "Guida Onnicomprensiva di Xanathar", "source_role": "authority", "authority_class": "licensed_translation"}
    attrs = {"livello": "1", "scuola": "Abiurazione", "gittata": "Incantatore", "durata": "1 round", "tempo_lancio": "1 reazione, che l'incantatore effettua", "componenti": "S"}
    spell = {**base("Assorbire Elementi", "spell", attrs, [src]), "id": "canonical"}
    extract = {**base("Assorbire Elementi", "spell", {**attrs, "scuola": "Invocazione"}, [{**src, "logical_source_id": "derived_class_ranger", "source_role": "extraction_aid", "authority_class": "extraction_aid", "page": 1}]), "id": "extract"}
    access = base_spell_access([spell, extract], "2014")
    assert access == [{"name": "Assorbire Elementi", "spellLevel": 1, "classes": ["druid", "ranger", "sorcerer", "wizard"], "coreIndexed": True}]
    assert base_spell_access([extract, spell], "2014") == access
    result = subclass_spell_cards([extract, spell], access, "2014")[0]
    assert result["id"] == "reference:canonical"
    assert result["attributes"]["absorb_elements_verified"] == {"types": ["acido", "freddo", "fulmine", "fuoco", "tuono"], "sides": 6, "up": 1, "resistance": "next-turn", "rider": "first-melee-hit-next-turn"}
    assert result["attributes"]["infligge_danno"] is False and result["attributes"]["concentrazione"] is False
    for bad in [extract, {**spell, "source_refs": [{**src, "page": 152}]}, {**spell, "source_refs": [{**src, "source_text_scope": "heading_only"}]}, {**spell, "review_status": "needs_review"}]:
        assert not base_spell_access([bad], "2014")
        assert not any("absorb_elements_verified" in r["attributes"] for r in subclass_spell_cards([bad], access, "2014"))
    assert not subclass_spell_cards([spell], access, "2024")


def test_spiritual_weapon_and_vampiric_touch_canonical_repeat_profiles_are_not_generic_immediate_damage():
    from phb_2014_spell_mechanics import phb_spell_mechanics
    spiritual = phb_spell_mechanics("arma spirituale", 2)
    assert spiritual["persistent_melee_verified"] == {"kind": "spiritual-weapon", "count": 1, "sides": 8, "upEvery": 2, "rangeMeters": 18, "moveMeters": 6, "reachMeters": 1.5, "damageType": "forza", "repeatAction": "bonus", "abilityDamage": True, "healHalf": False, "concentration": False}
    vamp = phb_spell_mechanics("tocco del vampiro", 3)
    assert vamp["persistent_melee_verified"] == {"kind": "vampiric-touch", "count": 3, "sides": 6, "upEvery": 1, "rangeMeters": 0, "moveMeters": 0, "reachMeters": 1.5, "damageType": "necrotico", "repeatAction": "action", "abilityDamage": False, "healHalf": True, "concentration": True}
    assert spiritual["attacco_incantesimo"] == vamp["attacco_incantesimo"] == "melee"
    assert "danno_dadi_verificati" not in spiritual and "danno_dadi_verificati" not in vamp
    assert phb_spell_mechanics("arma spirituale", 3) == {} and phb_spell_mechanics("tocco del vampiro", 2) == {}


def test_illusion_defenses_exact_phb_profiles():
    from phb_2014_spell_mechanics import phb_spell_mechanics
    assert phb_spell_mechanics("immagine speculare", 2) == {"illusion_defense_verified": {"kind": "mirror", "duplicates": 3, "thresholds": [11, 8, 6], "acBase": 10}}
    assert phb_spell_mechanics("sfocatura", 2) == {"illusion_defense_verified": {"kind": "blur", "disadvantage": True}}
    assert phb_spell_mechanics("immagine speculare", 1) == {}
    assert phb_spell_mechanics("sfocatura", 3) == {}


def test_complete_artificer_list_uses_exact_owner_page_and_verified_spell_identity():
    from class_play_catalog import (ARTIFICER_SPELL_TIERS, _ARTIFICER_LIST_PAGE_SHA,
                                    base_spell_access, class_spell_list_coverage)

    page = {"logical_source_id": "tce_2020_it", "source_role": "original_pdf_visual_section_verified",
            "physical_page_start": 13, "physical_page_end": 13, "physical_sha256": _ARTIFICER_LIST_PAGE_SHA}
    names = {0: "Trucchetti (Livello 0)", **{n: f"{n}° Livello" for n in range(1, 6)}}
    tables = [base(name, "other", {"classe": "Artefice", "tipo_contenuto": "spell_list"}, [page])
              for name in names.values()]
    counts = {0: 23, 1: 18, 2: 21, 3: 15, 4: 11, 5: 7}
    assert {level: len(entries) for level, entries in ARTIFICER_SPELL_TIERS.items()} == counts
    additions = {
        0: ("Lama Rombante", "Lama Verdefiamma", "Lenza Elettrizzante", "Turbine di Spade"),
        1: ("Miscela Caustica di Tasha",),
        3: ("Fortezza della Mente", "Respirare Sott'Acqua", "Rinascita", "Servitore Minuscolo", "Sonnellino", "Velocità", "Volare"),
        4: ("Evoca Costrutto",),
    }
    # The complete list is only an eligibility index; a separate reviewed
    # actual spell record and exact tier are still required.
    spells = [base(name, "spell", {"livello": level, "tempo_lancio": "1 azione", "durata": "Istantanea"})
              for level, entries in ARTIFICER_SPELL_TIERS.items() for name in entries]
    access = base_spell_access(spells, "2014", tables)
    art = {row["name"]: row for row in access if "artificer" in row["classes"]}
    assert len(art) == 95
    cards = subclass_spell_cards(spells, access, "2014")
    result = class_spell_list_coverage([], [], access, cards, "2014", artificer_tables=tables)[0]
    assert (result["classId"], result["available"], result["expected"], result["complete"]) == ("artificer", 95, 95, True)
    assert result["source"]["physicalPage"] == 13 and result["source"]["page"] == 12

    from reference_library import normalize_reference_name
    added = [base(name, "spell", {"livello": level, "tempo_lancio": "1 azione", "durata": "1 round"})
             for level, entries in additions.items() for name in entries]
    actual = base_spell_access(added, "2014", tables)
    assert {normalize_reference_name(row["name"]) for row in actual if "artificer" in row["classes"]} == {
        normalize_reference_name(row["name"]) for row in added}
    assert all("artificer" not in row.get("optionalClasses", []) for row in actual)
    old = [{**table, "source_refs": [{**page, "physical_sha256": "wrong"}]} for table in tables]
    assert not any("artificer" in row["classes"] for row in base_spell_access(added, "2014", old))
    assert not class_spell_list_coverage([], [], access, cards, "2014", artificer_tables=old)
    assert not class_spell_list_coverage([], [], access, cards, "2014", artificer_tables=tables[:-1])
    excluded = [{**added[0], "review_status": "needs_review"},
                {**added[1], "attributes": {**added[1]["attributes"], "livello": 1}}]
    assert not any("artificer" in row["classes"] for row in base_spell_access(excluded, "2014", tables))
    assert not base_spell_access(spells, "2024", tables)
    assert not class_spell_list_coverage([], [], access, cards, "2024", artificer_tables=tables)
    missing = class_spell_list_coverage([], [], access, cards[:-1], "2014", artificer_tables=tables)[0]
    assert missing["available"] == 94 and not missing["complete"] and missing["missing"][0]["reason"] == "mechanics"


def test_read_only_class_catalog_exposes_complete_artificer_membership_to_other_class_feat(monkeypatch):
    import asyncio
    from types import SimpleNamespace
    from fastapi import Response
    from routers import library
    from class_play_catalog import _ARTIFICER_LIST_PAGE_SHA

    refs = [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_visual_section_verified",
             "physical_page_start": 13, "physical_page_end": 13, "physical_sha256": _ARTIFICER_LIST_PAGE_SHA}]
    tables = [base(name, "other", {"classe": "Artefice", "tipo_contenuto": "spell_list"}, refs)
              for name in ["Trucchetti (Livello 0)", *(f"{n}° Livello" for n in range(1, 6))]]
    spells = [base("Lama Rombante", "spell", {"livello": 0, "tempo_lancio": "1 azione", "durata": "1 round"}),
              base("Miscela Caustica di Tasha", "spell", {"livello": 1, "tempo_lancio": "1 azione", "durata": "1 minuto"}),
              base("Servitore Minuscolo", "spell", {"livello": 3, "tempo_lancio": "1 minuto", "durata": "8 ore"})]

    async def read(user_id, **kwargs):
        assert user_id == "owner-test"
        kind = kwargs.get("reference_types")
        if kind == {"other"} and "trucchetti livello 0" in kwargs.get("normalized_names", ()):
            assert kwargs.get("play_metadata_only") is True
            return tables
        if kind == {"spell"}:
            assert kwargs.get("play_metadata_only") is True
            return spells
        return []

    monkeypatch.setattr(library, "private_reference_records", read)
    cat = asyncio.run(library.read_only_class_play_catalog(Response(), edition="2014", demo=False, artificer=False,
                                                         user=SimpleNamespace(user_id="owner-test"), db=None))
    assert {r["name"] for r in cat["baseSpellAccess"] if "artificer" in r["classes"]} == {s["name"] for s in spells}
    assert {r["name"] for r in cat["baseSpells"]} == {s["name"] for s in spells}
    assert next(r for r in cat["classSpellListCoverage"] if r["classId"] == "artificer")["available"] == 3


def test_xanathar_complete_supplement_spell_list_exact_membership_and_source():
    from class_play_catalog import base_spell_access, class_spell_list_coverage
    from xgte_2014_class_spell_lists import XGTE_CLASS_SPELL_LISTS
    from reference_library import normalize_reference_name as norm

    source = {"logical_source_id": "xgte_2017_it", "ruleset": "2014", "source_status": "active",
              "source_role": "authority", "authority_class": "licensed_translation", "page": 151}
    counts = {"bard": 12, "cleric": 7, "druid": 40, "wizard": 77,
              "paladin": 3, "ranger": 9, "sorcerer": 55, "warlock": 36}
    assert {cls: sum(len(v) for v in tiers.values()) for cls, tiers in XGTE_CLASS_SPELL_LISTS.items()} == counts
    expected = {}
    for cls, tiers in XGTE_CLASS_SPELL_LISTS.items():
        for level, names in tiers.items():
            for name in names:
                expected.setdefault((norm(name), level), set()).add(cls)
    assert len(expected) == 95 and sum(len(v) for v in expected.values()) == 239
    spells = [base(name, "spell", {"livello": level, "tempo_lancio": "1 azione", "durata": "1 round"}, [source])
              for name, level in expected]
    absorb = next(r for r in spells if r["name"] == "assorbire elementi")
    absorb["attributes"].update({"scuola": "Abiurazione", "gittata": "Incantatore", "tempo_lancio": "1 reazione", "componenti": "S"})
    access = base_spell_access(spells, "2014")
    assert {(norm(r["name"]), r["spellLevel"]): set(r["classes"]) for r in access} == expected
    cards = subclass_spell_cards(spells, access, "2014")
    coverage = class_spell_list_coverage([], [], access, cards, "2014", xgte_spell_records=spells)
    assert len(coverage) == 8 and all(r["kind"] == "supplement" and r["complete"] for r in coverage)
    assert sum(r["available"] for r in coverage) == 239
    assert {r["classId"]: r["available"] for r in coverage} == counts

    chaos = base("Dardo di Caos", "spell", {"livello": 1}, [source])
    assert base_spell_access([chaos], "2014")[0]["classes"] == ["sorcerer"]
    for change in ({"source_status": "archived"}, {"ruleset": "2024"}, {"source_role": "heading"},
                   {"source_text_scope": "heading_only"}, {"page": 148}, {"authority_class": "unverified"}):
        assert not base_spell_access([{**chaos, "source_refs": [{**source, **change}]}], "2014")
    assert not base_spell_access([{**chaos, "review_status": "needs_review"}], "2014")
    assert not base_spell_access([{**chaos, "attributes": {"livello": 2}}], "2014")
    assert not base_spell_access([chaos], "2024")
    assert not class_spell_list_coverage([], [], access, cards, "2014")
    incomplete = class_spell_list_coverage([], [], access, cards[:-1], "2014", xgte_spell_records=spells)
    assert any(not r["complete"] and r["missing"][0]["reason"] == "mechanics" for r in incomplete)


def test_xanathar_membership_survives_duplicate_spell_order_and_optional_overlap():
    from class_play_catalog import base_spell_access, _REVIEWED_TASHA_OPTIONAL_LISTS, _TASHA_OPTIONAL_SOURCE_SHA
    source = {"logical_source_id": "xgte_2017_it", "ruleset": "2014", "source_status": "active",
              "source_role": "authority", "authority_class": "licensed_translation", "page": 169}
    actual = base("Sonnellino", "spell", {"livello": 3}, [source])
    duplicate = {**base("Sonnellino", "spell", {"livello": 3}), "id": "copy"}
    assert base_spell_access([actual, duplicate], "2014") == base_spell_access([duplicate, actual], "2014")
    assert base_spell_access([actual, duplicate], "2014")[0]["classes"] == ["bard", "sorcerer", "wizard"]
    # This optional Tasha list must not affect core Xanathar membership,
    # even with an explicit stale class label in a duplicate record.
    anchor = "ref_da74ddabf2914a6e9091e69e33c4c3dd"
    title, parent, _, unlock, first, last, _ = _REVIEWED_TASHA_OPTIONAL_LISTS[anchor]
    table = {**base(title, "class_feature", {"classe": parent, "tipo_contenuto": "class_feature_spell_list"},
                    [{"logical_source_id": "tce_2020_it", "physical_sha256": _TASHA_OPTIONAL_SOURCE_SHA,
                      "physical_page_start": first, "physical_page_end": last, "source_role": "original_pdf_full_page_visual_verified"}]),
             "id": anchor, "parent_class": parent, "level": str(unlock)}
    assert base_spell_access([actual, duplicate], "2014", optional_tables=[table])[0]["classes"] == ["bard", "sorcerer", "wizard"]


def test_exact_owner_tasha_replica_tables_project_49_entries_without_manual_prose():
    identifiers = [(2, 23, 8, "ref_d2f6c80b03335af9a45f5bd35a5c2493"),
                   (6, 23, 8, "ref_e88493cf2a5453f4a237b1f199cb9853"),
                   (10, 23, 21, "ref_5d93ce10a4a05ec78b60df4b752f8ce1"),
                   (14, 24, 12, "ref_ed6ed9a436975b518b09cff60a790188")]
    rows = []
    for level, page, count, rid in identifiers:
        attrs = {"tipo_contenuto": "tabella_12", "numero_voci": count} if level == 14 else {"tipo_contenuto": "tabella_repliche", "numero_oggetti_tabella": count}
        refs = [{"logical_source_id": "tce_2020_it", "source_role": "owner_original_pdf_visual_verified", "physical_page_start": page, "physical_page_end": page,
                 "physical_sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"}]
        rows.append({**base(f"Oggetti Replicabili (Artefice Di {level}° Livello)", "other", attrs, refs), "id": rid})
    result = class_play_catalog(rows, "2014")
    assert [(r["level"], r["expected"], r["available"]) for r in result["replicaTableCoverage"]] == [(2, 8, 8), (6, 8, 8), (10, 21, 21), (14, 12, 12)]
    items = {x["name"]: x for x in result["replicas"]}
    assert len(items) == 49
    assert items["Borsa conservante"]["level"] == 2 and items["Borsa conservante"]["target"] == "bag" and not items["Borsa conservante"]["attune"]
    assert items["Lenti dello charme"]["level"] == 6 and items["Lenti dello charme"]["attune"]
    assert items["Faretra di Ehlonna"]["level"] == 10 and not items["Faretra di Ehlonna"]["attune"]
    assert items["Corno della distruzione"]["level"] == 14 and not items["Corno della distruzione"]["attune"]
    assert items["Stivali della velocità"]["source"]["physicalPage"] == 24 and items["Stivali della velocità"]["attune"]
    assert all("full_text" not in r and "description" not in r for r in items.values())
    wrong = {**rows[0], "source_refs": [{**rows[0]["source_refs"][0], "physical_sha256": "wrong"}]}
    assert class_play_catalog([wrong], "2014")["replicaTableCoverage"] == []
    assert class_play_catalog([wrong], "2014")["replicas"] == []
    assert class_play_catalog(rows, "2024")["replicas"] == []


def test_common_magic_replica_selection_excludes_potion_scroll_rarer_untrusted_or_unverified_attunement():
    def item(name, typ, rarity="Comune", attunement="No", **overrides):
        return {**base(name, "magic_item", {"tipo": typ, "rarita": rarity, "sintonia": attunement}), **overrides}
    rows = [item("Bacchetta dei Sorrisi", "Bacchetta"), item("Spada del Tocco Lunare", "Arma (qualsiasi spada)"),
            item("Amuleto del Frammento Oscuro", "Oggetto magico", attunement="Richiede sintonia"), item("Oggetto complesso", "Oggetto meraviglioso"),
            item("Pozione di Scalare", "Oggetto magico"), item("Pergamena di protezione", "Pergamena"), item("Anello raro", "Anello", rarity="Raro"),
            item("Bacchetta non verificata", "Bacchetta", review_status="pending"), item("Bacchetta incerta", "Bacchetta", attunement="")]
    result = class_play_catalog(rows, "2014")
    by_name = {r["name"]: r for r in result["replicas"]}
    assert set(by_name) == {"Bacchetta dei Sorrisi", "Spada del Tocco Lunare", "Amuleto del Frammento Oscuro", "Oggetto complesso"}
    assert by_name["Bacchetta dei Sorrisi"]["target"] == "wand"
    assert by_name["Spada del Tocco Lunare"]["target"] == "sword"
    assert by_name["Amuleto del Frammento Oscuro"]["attune"] and by_name["Amuleto del Frammento Oscuro"]["level"] == 2
    assert by_name["Oggetto complesso"]["target"] == "unverified"
    assert all(r["kind"] == "commonItem" and r["level"] == 2 for r in by_name.values())
    assert class_play_catalog(rows, "2024")["replicas"] == []


def test_common_replicas_route_reads_only_owner_scoped_common_metadata_for_artificer(monkeypatch):
    import asyncio
    from types import SimpleNamespace
    from fastapi import Response
    from routers import library
    calls = []
    common = base("Bacchetta dei Sorrisi", "magic_item", {"tipo": "Bacchetta", "rarita": "Comune", "sintonia": "No"})
    async def read(owner, **kwargs):
        calls.append((owner, kwargs))
        if kwargs["reference_types"] == {"magic_item"}:
            assert kwargs["play_metadata_only"] is True
            assert kwargs["attribute_in"][1] == {"comune", "Comune", "common", "Common"}
            return [common] if kwargs["attribute_in"][0] == "rarita" else []
        return []
    monkeypatch.setattr(library, "private_reference_records", read)
    user = SimpleNamespace(user_id="owner-test")
    out = asyncio.run(library.read_only_class_play_catalog(Response(), edition="2014", demo=False, artificer=True, user=user, db=None))
    assert [r["name"] for r in out["replicas"]] == [common["name"]]
    assert all(owner == "owner-test" for owner, _ in calls)
    first = len(calls)
    asyncio.run(library.read_only_class_play_catalog(Response(), edition="2014", demo=False, artificer=False, user=user, db=None))
    assert not any(args["reference_types"] == {"magic_item"} for _, args in calls[first:])


def test_metadata_attribute_in_filter_keeps_owner_boundary_in_memory():
    import asyncio
    from types import SimpleNamespace
    from core.db import MemoryCollection
    from services.library import private_reference_records
    table = MemoryCollection()
    table.rows = [
        {"id": "mine-common", "user_id": "owner", "reference_type": "magic_item", "attributes": {"rarita": "Comune"}},
        {"id": "mine-rare", "user_id": "owner", "reference_type": "magic_item", "attributes": {"rarita": "Raro"}},
        {"id": "other-common", "user_id": "other", "reference_type": "magic_item", "attributes": {"rarita": "Comune"}},
    ]
    result = asyncio.run(private_reference_records("owner", db=SimpleNamespace(private_reference_records=table), reference_types={"magic_item"}, attribute_in=("rarita", {"Comune", "comune"}), play_metadata_only=True))
    assert [r["id"] for r in result] == ["mine-common"]


def test_exact_common_replica_source_facts_include_restrictions_and_tattoo_eligibility():
    def original(rid, name, logical, page, typ="Oggetto magico", attune="Richiede sintonia"):
        return {**base(name, "magic_item", {"tipo": typ, "rarita": "Comune", "sintonia": attune},
                       [{"logical_source_id": logical, "page": page, "ruleset": "2014", "source_status": "active"}]), "id": rid}
    hat = original("ref_93f464d8a216519baf0a58cee75ec107", "Cappello Della Magia Accademica", "xgte_2017_it", 139)
    blade = original("ref_a390ec3e3fa358fab5e42a0842f362a5", "Lama Da Braccio", "erlw_2019_it", 279)
    pen = original("ref_31618bf0a28d5513af08158ef58c7b5c", "Penna Dello Scrivano", "erlw_2019_it", 279)
    tattoo = {**base("Tatuaggio del Miniaturista", "magic_item", {"tipo": "Tatuaggio", "rarita": "Comune", "sintonia": "Sì"},
                      [{"logical_source_id": "tce_2020_it", "source_role": "original_pdf_magic_item_audit_complete", "physical_page_start": 134, "physical_page_end": 134,
                        "physical_sha256": "3265347cd656a82ce6401ad79962b2dbbda6156a5866c488473211fb89e2f71e"}]), "id": "ref_85c5cc3a7899b2a540ac8a805eea9f52"}
    rows = {r["name"]: r for r in class_play_catalog([hat, blade, pen, tattoo], "2014")["replicas"]}
    assert rows[hat["name"]]["attunementRestriction"] == "class:wizard"
    assert rows[blade["name"]]["attunementRestriction"] == "race:forgiato" and rows[blade["name"]]["target"] == "one_hand_melee"
    assert rows[pen["name"]]["attunementRestriction"] == "mark:scrittura"
    assert rows[tattoo["name"]]["source"]["physicalPage"] == 134 and rows[tattoo["name"]]["attune"] and rows[tattoo["name"]]["target"] == "unverified"
    wrong = {**hat, "source_refs": [{**hat["source_refs"][0], "page": 140}]}
    assert "attunementRestriction" not in class_play_catalog([wrong], "2014")["replicas"][0]
    wrong_tattoo = {**tattoo, "source_refs": [{**tattoo["source_refs"][0], "physical_sha256": "wrong"}]}
    assert class_play_catalog([wrong_tattoo], "2014")["replicas"] == []
