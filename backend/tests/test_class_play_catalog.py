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
    assert catalog["weapons"][0]["finesse"] and catalog["weapons"][0]["thrown"]
    assert class_play_catalog([rogue, weapon], "2024")["weapons"] == []


def test_only_verified_phb_spells_no_description_or_raw_text():
    spell = base("Dardo Incantato", "spell", {"livello": 1, "tempo_lancio": "1 azione", "durata": "Istantanea"},
                 [{"ruleset": "2014", "source_status": "active", "logical_source_id": "phb_2014_it"}])
    catalog = class_play_catalog([spell, {**spell, "name": "Altro incantesimo"}], "2014")
    assert len(catalog["spells"]) == 1
    assert catalog["spells"][0]["id"].startswith("demo:")
    assert "description" not in catalog["spells"][0]
