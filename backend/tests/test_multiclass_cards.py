import asyncio
from types import SimpleNamespace

import pytest
import server



def test_multiclass_card_save_reload_and_advance_only_the_selected_class():
    db = SimpleNamespace(cards=server.MemoryCollection(), private_reference_records=server.MemoryCollection())
    user = server.User(user_id="owner-1", email="player@example.test", name="Player")
    initial = {"classe": "Ladro", "sottoclasse": "Furfante", "livello": 5, "regolamento": "2014",
               "des": 14, "for": 10, "dadi_vita": "3d8 + 2d10", "bonus_competenza": 3,
               "livelli_classi": [{"classe": "Ladro", "livello": 3, "sottoclasse": "Furfante"},
                                 {"classe": "Guerriero", "livello": 2}]}
    card = asyncio.run(server.create_card(server.CardCreate(type="character", name="Collaudo", attributes=initial), user, db=db))
    assert asyncio.run(server.get_card(card.id, user, db=db)).attributes == initial
    advanced = {**initial, "livello": 6, "dadi_vita": "3d8 + 3d10",
                "livelli_classi": [initial["livelli_classi"][0], {"classe": "Guerriero", "livello": 3, "sottoclasse": "Campione"}]}
    saved = asyncio.run(server.update_card(card.id, server.CardUpdate(attributes=advanced, version=card.version), user, db=db))
    assert asyncio.run(server.get_card(card.id, user, db=db)).attributes == advanced
    assert saved.attributes["livelli_classi"][0] == initial["livelli_classi"][0]
    for invalid in ({**advanced, "livello": 8}, {**advanced, "des": 12, "livello": 7,
                     "livelli_classi": [*advanced["livelli_classi"], {"classe": "Mago", "livello": 1}]}):
        with pytest.raises(server.HTTPException) as exc:
            asyncio.run(server.update_card(card.id, server.CardUpdate(attributes=invalid, version=saved.version), user, db=db))
        assert exc.value.status_code == 400
    assert asyncio.run(server.get_card(card.id, user, db=db)).attributes == advanced
    # An unchanged composition remains playable, including older records or
    # temporary ability penalties. It is not re-entering any class.
    played = {**advanced, "des": 11, "pf_attuali": 12}
    played_card = asyncio.run(server.update_card(card.id, server.CardUpdate(attributes=played, version=saved.version), user, db=db))
    assert played_card.attributes == played
    # A legitimate level in an existing class is still allowed after loss of
    # an ability score, while switching to a new class must meet prerequisites.
    continued = {**played, "livello": 7, "livelli_classi": [
        played["livelli_classi"][0], {"classe": "Guerriero", "livello": 4, "sottoclasse": "Campione"}]}
    assert asyncio.run(server.update_card(card.id, server.CardUpdate(attributes=continued, version=played_card.version), user, db=db)).attributes == continued


@pytest.mark.parametrize("patch", [
    {"livello": 5}, {"regolamento": "2024"}, {"des": 12},
    {"livelli_classi": [{"classe": "Ladro", "livello": 2, "sottoclasse": "Furfante"}, {"classe": "Guerriero", "livello": 2}]},
    {"livelli_classi": [{"classe": "Ladro", "livello": 2}, {"classe": "Ladro", "livello": 2}]},
    {"livelli_classi": "Ladro/Guerriero"},
])
def test_invalid_new_multiclass_card_does_not_save(patch):
    db = SimpleNamespace(cards=server.MemoryCollection(), private_reference_records=server.MemoryCollection())
    user = server.User(user_id="owner-1", email="player@example.test", name="Player")
    attrs = {"classe": "Ladro", "livello": 4, "regolamento": "2014", "des": 13,
             "livelli_classi": [{"classe": "Ladro", "livello": 2}, {"classe": "Guerriero", "livello": 2}], **patch}
    with pytest.raises(server.HTTPException) as exc:
        asyncio.run(server.create_card(server.CardCreate(type="character", name="Collaudo", attributes=attrs), user, db=db))
    assert exc.value.status_code == 400
    assert db.cards.rows == []
