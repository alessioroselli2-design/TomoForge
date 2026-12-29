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
