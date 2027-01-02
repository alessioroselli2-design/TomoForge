from copy import deepcopy
from types import SimpleNamespace

import asyncio
from starlette.responses import Response

from ranger_companion_catalog import ranger_companion_catalog


def monster(name, actions, *, size="Media", cr="1/4 (50 PE)", traits=None):
    return {"id": name, "name": name, "reference_type": "monster", "review_status": "verified",
            "attributes": {"tipo_creatura": "Bestia", "taglia": size, "grado_sfida": cr,
                           "velocita": "12 m", "classe_armatura": "13 (armatura naturale)",
                           "punti_ferita": "11 (2d8 + 2)",
                           "caratteristiche": {"for": 12, "des": 15, "cos": 12, "int": 3, "sag": 12, "car": 6},
                           "azioni": actions, "tratti": traits or [], "abilita": "Percezione +3"},
            "source_refs": [{"ruleset": "2014", "source_status": "active", "page": 320, "source_title": "Manuale"}]}


def attack(name, desc):
    return {"nome": name, "descrizione": desc}


def test_companion_projection_only_reviewed_size_cr_stat_block_and_no_prose():
    wolf = monster("Lupo", [attack("Morso", "+4, portata 1,5 m; 7 (2d4+2) danni perforanti; TS Forza CD 11 o bersaglio prono.")])
    heading = deepcopy(wolf)
    heading["id"] = heading["name"] = "Solo titolo"
    heading["source_refs"][0]["source_text_scope"] = "heading_only"
    wrong = deepcopy(wolf)
    wrong["id"] = wrong["name"] = "Regole nuove"
    wrong["source_refs"][0]["ruleset"] = "2024"
    out = ranger_companion_catalog([wolf, heading, wrong, monster("Grande", [], size="Grande"),
                                    monster("Troppo forte", [], cr="1/2"), monster("Rana", [], size="Minuscola", cr="0")], "2014")
    assert [r["name"] for r in out] == ["Lupo", "Rana"]
    w = out[0]
    assert w["size"] == "medium" and w["hp"] == 11 and w["hitDice"] == 2 and w["die"] == 8
    assert w["attackProfiles"]["attacks"][0]["rider"] == {"kind": "prone", "ability": "for", "dc": 11}
    assert "actions" not in w and "traits" not in w and "description" not in w
    assert out[1]["attackProfiles"]["attacks"] == []
    assert ranger_companion_catalog([wolf], "2024") == []


def test_companion_fixed_damage_poison_half_grapple_and_multiattack_sources():
    bat = monster("Pipistrello", [attack("Morso", "+0, portata 1,5 m; 1 danno perforante.")], size="Minuscola")
    serpent = monster("Serpente", [attack("Morso", "Attacco con arma da mischia: +6 a colpire, portata 3 m, un bersaglio. Colpito: 6 (1d4 + 4) danni perforanti; il bersaglio deve effettuare un tiro salvezza su Costituzione CD 11: con fallimento subisce 10 (3d6) danni da veleno, con successo metà.")])
    crab = monster("Granchio", [attack("Chela", "Attacco con arma da mischia: +3 a colpire, portata 1,5 m, un bersaglio. Colpito: 4 (1d6 + 1) danni contundenti; il bersaglio è afferrato (CD 11 per sfuggire). Il granchio ha due chele, ognuna delle quali può afferrare soltanto un bersaglio.")])
    badger = monster("Tasso Gigante", [attack("Multiattacco", "Il tasso effettua due attacchi: uno con il morso e uno con gli artigli."), attack("Morso", "+3 a colpire, portata 1,5 m; 4 (1d6 + 1) danni perforanti."), attack("Artigli", "+3 a colpire, portata 1,5 m; 6 (2d4 + 1) danni taglienti.")])
    out = {r["name"]: r["attackProfiles"] for r in ranger_companion_catalog([bat, serpent, crab, badger], "2014")}
    assert out["Pipistrello"]["attacks"][0]["count"] == 0
    assert out["Pipistrello"]["attacks"][0]["fixed"] == 1
    assert out["Serpente"]["attacks"][0]["rider"] == {"kind": "poison", "ability": "cos", "dc": 11, "count": 3, "sides": 6, "fixed": 0, "success": "half"}
    assert out["Granchio"]["attacks"][0]["grapple"] == {"dc": 11, "limit": 2, "restrained": False}
    assert out["Tasso Gigante"]["multiattack"] == ["1", "2"]


def test_companion_traits_source_match_charge_relentless_and_pounce():
    boar = monster("Cinghiale", [attack("Zanne", "+3 a colpire, portata 1,5 m; 4 (1d6 + 1) danni taglienti.")],
                   traits=[attack("Carica", "Se muove 6 m in linea retta e colpisce con Zanne, aggiunge 3 (1d6) danni taglienti e TS Forza CD 11 o bersaglio prono."),
                           attack("Implacabile (1/riposo breve o lungo)", "Se subisce 7 danni o meno che lo porterebbero a 0 PF, rimane invece a 1 PF.")])
    panther = monster("Pantera", [attack("Morso", "+4, portata 1,5 m; 5 (1d6+2) danni perforanti."), attack("Artigli", "+4, portata 1,5 m; 4 (1d4+2) danni taglienti.")],
                      traits=[attack("Balzo", "Dopo 6 m in linea retta se colpisce con Artigli, TS Forza CD 12 o bersaglio prono; se cade prono può effettuare Morso come azione bonus.")])
    out = {r["name"]: r["combatTraits"] for r in ranger_companion_catalog([boar, panther], "2014")}
    assert out["Cinghiale"]["charge"] == {"attackId": "0", "dc": 11, "distance": 6, "sides": 6, "fixed": 0, "type": "tagliente"}
    assert out["Cinghiale"]["relentless"] == {"threshold": 7, "hp": 1}
    assert out["Pantera"]["pounce"] == {"attackId": "1", "bonusId": "0", "dc": 12, "distance": 6}


def test_class_play_companions_are_opt_in_and_owner_scoped(monkeypatch):
    from routers import library
    calls = []
    wolf = monster("Lupo", [attack("Morso", "+4, portata 1,5 m; 7 (2d4+2) danni perforanti.")])
    async def read(user_id, **kwargs):
        calls.append((user_id, kwargs))
        return [wolf] if kwargs.get("attribute_equals") == ("tipo_creatura", "Bestia") else []
    monkeypatch.setattr(library, "private_reference_records", read)
    user = SimpleNamespace(user_id="owner-test")
    plain = asyncio.run(library.read_only_class_play_catalog(Response(), edition="2014", demo=False, artificer=False, summons=False, companions=False, user=user, db=None))
    assert "beastCompanions" not in plain
    assert not any(c[1].get("reference_types") == {"monster"} for c in calls)
    calls.clear()
    result = asyncio.run(library.read_only_class_play_catalog(Response(), edition="2014", demo=False, artificer=False, summons=False, companions=True, user=user, db=None))
    assert len(result["beastCompanions"]) == 1
    assert "summonCreatures" not in result
    assert all(c[0] == "owner-test" for c in calls)
    monster_calls = [c[1] for c in calls if c[1].get("reference_types") == {"monster"}]
    assert monster_calls and all(x["play_metadata_only"] and x["attribute_equals"][1] in library.BEAST_TYPES for x in monster_calls)
