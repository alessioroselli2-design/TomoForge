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


def test_wild_attack_projection_recognizes_compact_and_full_profiles_without_guessing_riders():
    from wild_attack_profiles import project_wild_attacks
    actions = [
        {"nome": "Multiattacco", "descrizione": "Un attacco Morso e uno Artigli."},
        {"nome": "Morso", "descrizione": "+6, portata 1,5 m; 8 (1d8 + 4) perforanti."},
        {"nome": "Artigli", "descrizione": "Attacco con Arma da Mischia: +6 al tiro per colpire, portata 1,5 m, un bersaglio. Colpito: 11 (2d6 + 4) danni taglienti."},
        {"nome": "Ragnatela (ricarica 5–6)", "descrizione": "Attacco a distanza +5, gittata 9/18 m; 7 (1d8+3) danni perforanti."},
        {"nome": "Morso Velenoso", "descrizione": "+5, portata 1,5 m; 7 (1d8 + 3) perforanti più 9 (2d8) da veleno, TS Costituzione CD 11 per metà veleno."},
        {"nome": "Raggio", "descrizione": "Attacco con incantesimo a distanza: +5, gittata 9 m; 7 (1d8+3) danni da fuoco."},
        {"nome": "Sommergere", "descrizione": "TS Forza CD15 o subisce 13 (2d8+4) danni contundenti."},
    ]
    got = project_wild_attacks(actions, {"for": 19, "des": 10}, 1)
    assert got["multiattack"] == ["1", "2"]
    assert [r["name"] for r in got["attacks"]] == ["Morso", "Artigli", "Morso Velenoso"]
    bite = got["attacks"][0]
    assert (bite["attackBonus"], bite["count"], bite["sides"], bite["fixed"], bite["damageType"]) == (6, 1, 8, 4, "perforante")
    assert bite["weapon"] and bite["strengthBased"] and not bite["manualRider"]
    assert got["attacks"][2]["rider"]["kind"] == "poison"
    assert not got["attacks"][2]["manualRider"]


def test_repeated_elemental_multiattack_and_primal_strike_projection():
    from wild_attack_profiles import project_wild_attacks
    got = project_wild_attacks([{"nome": "Multiattacco", "descrizione": "Due attacchi Schianto."},
                                {"nome": "Schianto", "descrizione": "Attacco in mischia +8, portata 3 m: 14 (2d8+5) danni contundenti."}],
                               {"for": 20, "des": 8}, 5)
    assert got["multiattack"] == ["1", "1"]
    assert got["attacks"][0]["strengthBased"]
    primal = reference("Colpo Primordiale", "class_feature", QA, "Attacchi magici contro resistenze e immunità.")
    assert wild_shape_rules([BASE, MOON, COMBAT, primal], "2014")["moon"]["primalStrike"]["level"] == 6
    assert "primalStrike" not in wild_shape_rules([BASE, MOON, COMBAT, {**primal, "review_status": "needs_review"}], "2014")["moon"]


def test_wolf_prone_spider_poison_and_acute_senses_project_only_readable_rules():
    from wild_attack_profiles import project_wild_attacks, project_wild_traits
    wolf = project_wild_attacks([{"nome": "Morso", "descrizione": "+4, portata 1,5 m; 7 (2d4 + 2) perforanti; TS Forza CD 11 o bersaglio prono."}], {"for": 12, "des": 15}, .25)
    assert wolf["attacks"][0]["rider"] == {"kind": "prone", "ability": "for", "dc": 11}
    assert not wolf["attacks"][0]["manualRider"]
    spider = project_wild_attacks([{"nome": "Morso", "descrizione": "+5, portata 1,5 m; 7 (1d8 + 3) perforanti più 9 (2d8) da veleno, TS Costituzione CD 11 per metà veleno. Se riduce a 0 PF, bersaglio stabile ma avvelenato e paralizzato per 1 ora."}], {"for": 14, "des": 16}, 1)
    assert spider["attacks"][0]["rider"] == {"kind": "poison", "ability": "cos", "dc": 11, "count": 2, "sides": 8, "fixed": 0}
    assert spider["attacks"][0]["manualRider"]
    traits = [
        {"nome": "Tattiche del branco", "descrizione": "Vantaggio ai tiri per colpire se un alleato non incapacitato è entro 1,5 m dal bersaglio."},
        {"nome": "Olfatto e udito acuti", "descrizione": "Vantaggio a Percezione basata su olfatto o udito."},
        {"nome": "Vista acuta", "descrizione": "Testo incompleto."},
    ]
    assert project_wild_traits(traits) == {"packTactics": True, "acuteSenses": ["hearing", "smell"]}
    assert project_wild_traits([{"nome": "Tattiche del branco", "descrizione": "Testo incompleto"}])["packTactics"] is False


def test_canonical_giant_spider_web_is_separate_recharge_action_and_escape_check():
    from wild_attack_profiles import project_wild_specials
    row = {"nome": "Ragnatela (ricarica 5–6)", "descrizione": "Attacco a distanza +5, gittata 9/18 m; creatura colpita trattenuta. TS Forza CD 12 o un'azione per liberarsi; ragnatela CA 10, 5 PF, vulnerabile al fuoco e immune ai danni contundenti, da veleno e psichici."}
    result = project_wild_specials("Ragno Gigante", [row])
    assert result == [{"id": "web", "kind": "web", "name": "Ragnatela", "attackBonus": 5, "range": 9, "longRange": 18,
                       "rechargeMin": 5, "escapeDC": 12, "objectAc": 10, "objectHp": 5,
                       "immunity": ["contundente", "veleno", "psichico"], "vulnerability": ["fuoco"]}]
    assert project_wild_specials("Ragno", [row]) == []
    assert project_wild_specials("Ragno Gigante", [row, row]) == []
    assert project_wild_specials("Ragno Gigante", [{**row, "descrizione": "Testo incompleto"}]) == []
    from wild_attack_profiles import project_wild_attacks
    assert project_wild_attacks([row], {"for": 14, "des": 16}, 1)["attacks"] == []
