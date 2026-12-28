import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest
from fastapi import HTTPException

from routers import cards


def test_level_up_preview_reads_only_owned_character_and_preserves_saved_values(monkeypatch):
    attributes = {"classe": "Druido", "livello": "5", "sag": "18", "slot_incantesimi": [
        {"livello": 3, "totale": 2, "usati": 2, "recupero": "lungo"},
    ]}
    character = {"type": "character", "version": 8, "attributes": attributes}
    find_one = AsyncMock(return_value=character)
    db = SimpleNamespace(cards=SimpleNamespace(find_one=find_one))
    record = {"name": "Druido", "normalized_name": "druido", "reference_type": "class",
              "source_refs": [{"ruleset": "2014"}], "attributes": {"dado_vita": "d8"}}
    monkeypatch.setattr(cards, "reference_is_trusted", lambda r: True)
    lookup = AsyncMock(return_value=[record])
    monkeypatch.setattr(cards, "private_reference_records", lookup)
    result = asyncio.run(cards.character_level_up_preview("card-1", SimpleNamespace(user_id="owner"), db))
    find_one.assert_awaited_once_with({"id": "card-1", "user_id": "owner"})
    assert result["version"] == 8
    assert [row["totale"] for row in result["next"]["slot_incantesimi"]] == [4, 3, 3]
    assert result["hit_die"] == "d8"
    assert character["attributes"]["livello"] == "5"
    assert attributes["slot_incantesimi"][0]["usati"] == 2


def test_level_up_preview_rejects_twentieth_level_and_falls_back_for_multiclass(monkeypatch):
    character = {"type": "character", "version": 3, "attributes": {"livello": "20", "classe": "Druido"}}
    db = SimpleNamespace(cards=SimpleNamespace(find_one=AsyncMock(return_value=character)))
    user = SimpleNamespace(user_id="owner")
    with pytest.raises(HTTPException) as error:
        asyncio.run(cards.character_level_up_preview("card-1", user, db))
    assert error.value.status_code == 400
    character["attributes"] = {"livello": "5", "classe": "Druido", "multiclasse": True}
    lookup = AsyncMock()
    monkeypatch.setattr(cards, "private_reference_records", lookup)
    result = asyncio.run(cards.character_level_up_preview("card-1", user, db))
    assert result["next"] == {}
    lookup.assert_not_called()


def test_level_up_preview_never_infers_2014_slots_for_explicit_2024(monkeypatch):
    character = {"type": "character", "version": 3, "attributes": {"livello": "5", "classe": "Druido", "regolamento": "D&D 5e 2024"}}
    db = SimpleNamespace(cards=SimpleNamespace(find_one=AsyncMock(return_value=character)))
    lookup = AsyncMock()
    monkeypatch.setattr(cards, "private_reference_records", lookup)
    result = asyncio.run(cards.character_level_up_preview("card-1", SimpleNamespace(user_id="owner"), db))
    assert result["next"] == {}
    lookup.assert_not_called()


def test_level_up_preview_rejects_missing_or_unowned_card(monkeypatch):
    find_one = AsyncMock(return_value=None)
    db = SimpleNamespace(cards=SimpleNamespace(find_one=find_one))
    lookup = AsyncMock()
    monkeypatch.setattr(cards, "private_reference_records", lookup)
    with pytest.raises(HTTPException) as error:
        asyncio.run(cards.character_level_up_preview("other-card", SimpleNamespace(user_id="owner"), db))
    assert error.value.status_code == 404
    find_one.assert_awaited_once_with({"id": "other-card", "user_id": "owner"})
    lookup.assert_not_called()
