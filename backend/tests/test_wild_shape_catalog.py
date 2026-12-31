from wild_shape_catalog import wild_shape_catalog, wild_shape_rules


def reference(name, kind, attributes, desc="", edition="2014", status="verified"):
    return {
        "id": name, "name": name, "reference_type": kind, "description": desc,
        "review_status": status, "attributes": attributes,
        "source_refs": [{"source_title": "Manuale", "ruleset": edition, "source_status": "active", "page": 66}],
    }


QA = {"phb2014_druid_class_features_qa_20261028": {"features_progression_mechanics_checked": True}}
BASE = reference("Forma Selvatica", "class_feature", {
    **QA, "utilizzi_per_riposo": 2, "limiti_forma_selvatica": [
        {"livello": 2, "gs_max": "1/4", "volo": False, "nuoto": False},
        {"livello": 4, "gs_max": "1/2", "volo": False, "nuoto": True},
        {"livello": 8, "gs_max": "1", "volo": True, "nuoto": True},
    ],
})
MOON = reference("Forme del Circolo", "class_feature", QA, "GS 1. Dal 6° livello: un terzo del livello, arrotondato per difetto.")
COMBAT = reference("Forma Selvatica da Combattimento", "class_feature", QA, "Attivazione come azione bonus.")


def test_rules_pull_verified_source_table_and_moon():
    rules = wild_shape_rules([BASE, MOON, COMBAT], "2014")
    assert [r["maxCr"] for r in rules["limits"]] == [.25, .5, 1]
    assert rules["moon"]["divisor"] == 3
    assert wild_shape_rules([BASE], "2014")["moon"] is None
    assert wild_shape_rules([BASE], "2024") is None
    assert wild_shape_rules([{**BASE, "review_status": "needs_review"}], "2014") is None
    assert wild_shape_rules([BASE, BASE], "2014") is None


def beast(name, speed, kind="Bestia", **kwargs):
    return reference(name, "monster", {
        "tipo_creatura": kind, "grado_sfida": "1/4 (50 PE)", "velocita": speed,
        "classe_armatura": "13 (armatura naturale)", "punti_ferita": "11 (2d8 + 2)",
        "caratteristiche": {"for": 12, "des": "15", "cos": 12, "int": 3, "sag": 12, "car": 6},
    }, **kwargs)


def test_only_verified_complete_beasts_with_exact_edition_and_explicit_movement():
    rows = [
        beast("Lupo", "12 m"), beast("Aquila", "1,5 m, volare 18 m"),
        beast("Pesce", "0 m, nuotare 12 m"), beast("Sciame", "9 m", "Sciame di bestie"),
        beast("Movimento ignoto", "sconosciuto"), beast("Non verificato", "9 m", status="needs_review"),
        beast("Revisione", "9 m", edition="2024"),
    ]
    got = {r["name"]: r for r in wild_shape_catalog(rows, "2014")}
    assert set(got) == {"Lupo", "Aquila", "Pesce"}
    assert got["Lupo"]["hp"] == 11 and got["Lupo"]["ac"] == 13
    assert got["Lupo"]["scores"]["des"] == 15
    assert got["Aquila"]["flight"] and got["Pesce"]["swim"]
    assert got["Lupo"]["source"]["edition"] == "2014"
    assert "description" not in got["Lupo"]


def test_moon_rule_projects_actual_slot_healing_and_elemental_cost_only_from_verified_records():
    combat = reference("Forma Selvatica da Combattimento", "class_feature", QA, "Azione bonus. Cura di 1d8 per livello dello slot.")
    elemental = reference("Forma Selvatica Elementale", "class_feature", QA, "Due utilizzi: aria, acqua, terra o fuoco.")
    rules = wild_shape_rules([BASE, MOON, combat, elemental], "2014")
    assert rules["moon"]["healing"]["sides"] == 8
    assert rules["moon"]["elemental"]["cost"] == 2
    assert rules["moon"]["elemental"]["level"] == 10
    assert "healing" not in wild_shape_rules([BASE, MOON, COMBAT], "2014")["moon"]
    assert "elemental" not in wild_shape_rules([BASE, MOON, combat, {**elemental, "review_status": "needs_review"}], "2014")["moon"]


def test_catalog_adds_only_four_verified_canonical_elementals_not_other_creatures():
    def elemental(name, cr=5):
        row = beast(name, "9 m, nuotare 27 m", "Elementale")
        row["attributes"]["grado_sfida"] = str(cr)
        row["source_refs"][0]["logical_source_id"] = "mm_2014_it"
        return row

    water = elemental("Elementale Dell'Acqua")
    air = elemental("Elementale Dell’Aria")
    other = elemental("Elementale del Fango")
    earth = elemental("Elementale della Terra", 6)
    fire = elemental("Elementale del Fuoco")
    fire["source_refs"][0]["logical_source_id"] = "other"
    got = wild_shape_catalog([water, air, other, earth, fire, beast("Lupo", "12 m")], "2014")
    assert {r["name"] for r in got} == {water["name"], air["name"], "Lupo"}
    assert all(r["formKind"] == "elemental" and r["cr"] == 5 for r in got if r["name"] != "Lupo")
    by_name = {r["name"]: r for r in got}
    assert by_name[water["name"]]["defenses"]["resistance"] == ["acido"]
    assert by_name[air["name"]]["defenses"]["nonmagicalPhysicalResistance"] is True
    assert "veleno" in by_name[air["name"]]["defenses"]["immunity"]
