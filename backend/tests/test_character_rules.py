from services.character_rules import casting_defaults, eligible_subclass_features


def druid():
    return {"name": "Druido", "reference_type": "class", "source_refs": [{"ruleset": "2014"}]}


def test_druid_level_six_casting_defaults():
    result = casting_defaults({"classe": "Druido", "livello": "6", "sag": "18"}, druid())
    assert result["cd_incantesimi"] == "15"
    assert result["bonus_attacco_incantesimi"] == "+7"
    assert result["bonus_competenza"] == "+3"
    assert [s["totale"] for s in result["slot_incantesimi"]] == [4, 3, 3]


def test_casting_does_not_guess_edition_or_multiclass():
    assert casting_defaults({"classe": "Druido", "livello": "6"}, {"name": "Druido"}) == {}
    assert casting_defaults({"classe": "Druido", "livello": "6", "multiclasse": ["Mago"]}, druid()) == {}
    assert "cd_incantesimi" not in casting_defaults({"classe": "Druido", "livello": "6"}, druid())


def test_subclass_features_select_parent_and_level():
    def feature(name, level, subclass="Circolo delle Stelle"):
        return {"name": name, "reference_type": "class_feature",
                "attributes": {"classe": "Druido", "sottoclasse": subclass, "livello": level}}
    records = [feature("Forma Siderale", 2), feature("Carta Celeste", 2),
               feature("Profezia Cosmica", 6), feature("Manto di Stelle", 14),
               feature("Forma Selvatica da Combattimento", 2, "Circolo della Luna"),
               feature("Forma Siderale", 2)]
    result = eligible_subclass_features(records, {"classe": "Druido", "sottoclasse": "Circolo delle Stelle", "livello": "6"})
    assert [r["name"] for r in result] == ["Carta Celeste", "Forma Siderale", "Profezia Cosmica"]
