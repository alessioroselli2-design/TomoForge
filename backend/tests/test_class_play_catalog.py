from class_play_catalog import class_play_catalog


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
