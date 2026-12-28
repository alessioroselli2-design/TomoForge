import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException, Response

from core import config
from core.db import MemoryCollection
from routers import media, public
from routers.rewards import RewardCode, RewardOffer, claim_reward, create_reward, preview_reward
from schemas.users import User
from services.reward_tokens import make_invitation, make_shared_artwork, read_invitation, read_shared_artwork


def users():
    return (User(user_id="master", email="master@example.com", name="Master"),
            User(user_id="player", email="player@example.com", name="Player"),
            User(user_id="other", email="other@example.com", name="Other"))


def test_signed_capabilities_expire_and_are_separate(monkeypatch):
    monkeypatch.setattr(config, "JWT_SECRET", "test-reward-secret")
    token, expires = make_invitation("sword", 2, now=100)
    assert read_invitation(token, now=101)["version"] == 2
    with pytest.raises(HTTPException) as expired:
        read_invitation(token, now=expires)
    assert expired.value.status_code == 410
    with pytest.raises(HTTPException):
        read_invitation(token[:-1] + ("0" if token[-1] != "0" else "1"), now=101)
    path = make_shared_artwork("artwork/master/sword.webp", "player")
    assert read_shared_artwork(path, user_id="player") == "artwork/master/sword.webp"
    with pytest.raises(HTTPException):
        read_shared_artwork(path, user_id="other")
    with pytest.raises(HTTPException):
        read_invitation(path.split("/", 1)[1], now=101)


def test_reward_copies_only_card_data_idempotently_without_duplicate_artwork(monkeypatch):
    monkeypatch.setattr(config, "JWT_SECRET", "test-reward-secret")
    master, player, other = users()
    db = SimpleNamespace(cards=MemoryCollection(), files=MemoryCollection())

    async def run():
        original = {"id": "sword", "user_id": "master", "type": "weapon", "name": "Spada",
                    "description": "Ricompensa", "attributes": {"danno": "1d8", "private_note": "secret"},
                    "reference_ids": ["private-doc"], "change_history": [{"secret": 1}],
                    "artwork_path": "artwork/master/sword.webp", "version": 3}
        await db.cards.insert_one(original)
        await db.files.insert_one({"storage_path": original["artwork_path"], "user_id": "master",
                                   "is_deleted": False, "content_type": "image/webp"})
        with pytest.raises(HTTPException) as denied:
            await create_reward(RewardOffer(card_id="sword"), Response(), user=player, db=db)
        assert denied.value.status_code == 404
        offer = await create_reward(RewardOffer(card_id="sword"), Response(), user=master, db=db)
        code = RewardCode(token=offer["token"])
        preview = await preview_reward(code, Response(), user=player, db=db)
        assert preview["card"]["attributes"] == {"danno": "1d8"}
        assert "reference_ids" not in preview["card"]
        assert "user_id" not in preview["card"]
        assert len(db.cards.rows) == 1
        copied = await claim_reward(code, Response(), user=player, db=db)
        assert len(db.cards.rows) == 2
        assert len(db.files.rows) == 1
        saved = await db.cards.find_one({"id": copied["card"]["id"], "user_id": "player"})
        assert saved["reference_ids"] == []
        assert saved["change_history"] == []
        assert await db.cards.find_one({"id": "sword"}) == original
        repeated = await claim_reward(code, Response(), user=player, db=db)
        assert repeated["already_received"] and repeated["card"]["id"] == copied["card"]["id"]
        assert len(db.cards.rows) == 2
        grant = copied["card"]["artwork_path"]
        monkeypatch.setattr(media, "get_object", lambda path: path.encode())
        monkeypatch.setattr(public, "get_object", lambda path: path.encode())
        assert (await media.download(grant, user=player, db=db)).body == original["artwork_path"].encode()
        with pytest.raises(HTTPException):
            await media.download(grant, user=other, db=db)
        with pytest.raises(HTTPException):
            await media.download(original["artwork_path"], user=player, db=db)
        assert (await public.public_download(grant, db=db)).body == original["artwork_path"].encode()
        another = await claim_reward(code, Response(), user=other, db=db)
        assert another["card"]["id"] != saved["id"]
        assert len(db.cards.rows) == 3
        assert len(db.files.rows) == 1
    asyncio.run(run())


def test_changed_card_and_character_cannot_be_shared(monkeypatch):
    monkeypatch.setattr(config, "JWT_SECRET", "test-reward-secret")
    master, player, _ = users()
    db = SimpleNamespace(cards=MemoryCollection(), files=MemoryCollection())

    async def run():
        await db.cards.insert_one({"id": "char", "user_id": "master", "type": "character", "name": "PG"})
        with pytest.raises(HTTPException):
            await create_reward(RewardOffer(card_id="char"), Response(), user=master, db=db)
        await db.cards.insert_one({"id": "potion", "user_id": "master", "type": "item", "name": "Pozione", "version": 0,
                                  "artwork_path": "artwork/other/private.webp"})
        await db.files.insert_one({"storage_path": "artwork/other/private.webp", "user_id": "other",
                                   "is_deleted": False, "content_type": "image/webp"})
        offer = await create_reward(RewardOffer(card_id="potion"), Response(), user=master, db=db)
        code = RewardCode(token=offer["token"])
        preview = await preview_reward(code, Response(), user=player, db=db)
        assert preview["card"]["artwork_path"] is None
        await db.cards.update_one({"id": "potion"}, {"$set": {"version": 1}})
        with pytest.raises(HTTPException) as changed:
            await claim_reward(code, Response(), user=player, db=db)
        assert changed.value.status_code == 409
        assert len(db.cards.rows) == 2
    asyncio.run(run())


def test_bundle_from_library_and_collection_is_atomic_and_owner_scoped(monkeypatch):
    from routers import rewards
    monkeypatch.setattr(config, "JWT_SECRET", "test-reward-secret")
    monkeypatch.setattr(rewards, "reference_is_trusted", lambda record: record.get("trusted") is True)
    monkeypatch.setattr(rewards, "reference_to_card_payload", lambda record: {
        "card_type": "armor", "name": record["name"], "description": "Scudo affidabile",
        "story": "", "content_language": "it", "attributes": {"classe_armatura": "+2", "private_note": "secret"},
    })
    master, player, other = users()
    db = SimpleNamespace(cards=MemoryCollection(), files=MemoryCollection(),
                         private_reference_records=MemoryCollection())

    async def run():
        await db.cards.insert_one({"id": "sword", "user_id": "master", "type": "weapon", "name": "Spada", "version": 1})
        await db.private_reference_records.insert_one({"id": "shield", "user_id": "master", "reference_type": "shield",
                                                        "name": "Scudo", "trusted": True})
        body = RewardOffer(items=[{"kind": "card", "id": "sword"}, {"kind": "library", "id": "shield"}])
        with pytest.raises(HTTPException):
            await create_reward(RewardOffer(items=[{"kind": "library", "id": "shield"}]), Response(), user=other, db=db)
        offer = await create_reward(body, Response(), user=master, db=db)
        code = RewardCode(token=offer["token"])
        preview = await preview_reward(code, Response(), user=player, db=db)
        assert [card["name"] for card in preview["cards"]] == ["Spada", "Scudo"]
        assert preview["cards"][1]["attributes"] == {"classe_armatura": "+2"}
        assert preview["cards"][1]["artwork_path"] is None
        assert len(db.cards.rows) == 1
        await db.private_reference_records.update_one({"id": "shield"}, {"$set": {"name": "Scudo modificato"}})
        with pytest.raises(HTTPException) as changed:
            await claim_reward(code, Response(), user=player, db=db)
        assert changed.value.status_code == 409
        assert len(db.cards.rows) == 1
        await db.private_reference_records.update_one({"id": "shield"}, {"$set": {"name": "Scudo"}})
        first = await claim_reward(code, Response(), user=player, db=db)
        second = await claim_reward(code, Response(), user=player, db=db)
        assert second["already_received"]
        assert [card["id"] for card in first["cards"]] == [card["id"] for card in second["cards"]]
        assert len(db.cards.rows) == 3
        assert len(db.private_reference_records.rows) == 1
    asyncio.run(run())


def test_mystery_claim_never_contains_source_and_release_has_own_domain(monkeypatch):
    import base64
    import json
    from services.reward_tokens import make_mystery_links, read_mystery_claim, read_mystery_release
    monkeypatch.setattr(config, "JWT_SECRET", "test-reward-secret")
    claim, release, expires, reveal_expires = make_mystery_links(
        "Anello sconosciuto", "Incisione antica", "master", {"kind": "card", "id": "secret-source"}, now=100
    )
    raw = claim.split(".")[0]
    visible = json.loads(base64.urlsafe_b64decode(raw + "=" * (-len(raw) % 4)))
    assert set(visible) == {"nonce", "exp", "title", "hint"}
    assert "secret-source" not in str(visible) and "master" not in str(visible)
    assert read_mystery_claim(claim, now=101)["title"] == "Anello sconosciuto"
    assert read_mystery_release(release, now=expires + 1)["item"]["id"] == "secret-source"
    with pytest.raises(HTTPException):
        read_mystery_claim(release, now=101)
    with pytest.raises(HTTPException):
        read_mystery_release(claim, now=101)
    with pytest.raises(HTTPException) as expired:
        read_mystery_claim(claim, now=expires)
    assert expired.value.status_code == 410
    with pytest.raises(HTTPException) as expired:
        read_mystery_release(release, now=reveal_expires)
    assert expired.value.status_code == 410


def test_mystery_reveal_preserves_original_card_identity_and_is_idempotent(monkeypatch):
    from routers.rewards import (
        MysteryOffer, create_mystery, preview_mystery, claim_mystery,
        preview_revelation, reveal_mystery,
    )
    from services.reward_tokens import is_sealed_mystery
    monkeypatch.setattr(config, "JWT_SECRET", "test-reward-secret")
    master, player, other = users()
    db = SimpleNamespace(cards=MemoryCollection(), files=MemoryCollection(), private_reference_records=MemoryCollection())

    async def run():
        original = {"id": "ring", "user_id": "master", "type": "item", "name": "Anello delle Stelle",
                    "description": "Potere segreto", "attributes": {"rarita": "Raro", "effetto": "Luce stellare"},
                    "artwork_path": "artwork/master/ring.webp", "version": 2}
        await db.cards.insert_one(original)
        await db.files.insert_one({"storage_path": original["artwork_path"], "user_id": "master",
                                   "is_deleted": False, "content_type": "image/webp"})
        body = MysteryOffer(item={"kind": "card", "id": "ring"}, title="Anello sconosciuto", hint="Incisione antica")
        with pytest.raises(HTTPException):
            await create_mystery(body, Response(), user=other, db=db)
        offer = await create_mystery(body, Response(), user=master, db=db)
        claim = RewardCode(token=offer["token"])
        release = RewardCode(token=offer["reveal_token"])
        hidden = await preview_mystery(claim, Response(), user=player, db=db)
        assert hidden["card"]["name"] == "Anello sconosciuto"
        assert hidden["card"]["artwork_path"] is None
        assert is_sealed_mystery(hidden["card"])
        assert "Anello delle Stelle" not in str(hidden) and "Luce stellare" not in str(hidden)
        assert "ring.webp" not in str(hidden) and len(db.cards.rows) == 1
        with pytest.raises(HTTPException):
            await preview_revelation(release, Response(), user=player, db=db)
        first = await claim_mystery(claim, Response(), user=player, db=db)
        card_id = first["card"]["id"]
        stored = await db.cards.find_one({"id": card_id, "user_id": player.user_id})
        acquired = stored["created_at"]
        repeated = await claim_mystery(claim, Response(), user=player, db=db)
        assert repeated["already_received"] and repeated["card"]["id"] == card_id
        assert len(db.cards.rows) == 2
        # The sealed card cannot be re-shared as a normal reward.
        with pytest.raises(HTTPException):
            await create_reward(RewardOffer(card_id=card_id), Response(), user=player, db=db)
        with pytest.raises(HTTPException):
            await preview_revelation(release, Response(), user=other, db=db)
        visible = await preview_revelation(release, Response(), user=player, db=db)
        assert visible["card"]["name"] == "Anello delle Stelle"
        assert visible["card"]["id"] == card_id
        assert is_sealed_mystery(await db.cards.find_one({"id": card_id}))
        # A Master can correct the source during a campaign before release.
        await db.cards.update_one({"id": "ring"}, {"$set": {"name": "Anello delle Costellazioni", "version": 3}})
        revealed = await reveal_mystery(release, Response(), user=player, db=db)
        assert revealed["card"]["id"] == card_id and revealed["card"]["name"] == "Anello delle Costellazioni"
        assert not is_sealed_mystery(revealed["card"])
        assert revealed["card"]["attributes"]["_tomeforge_mystery"]["found_as"] == "Anello sconosciuto"
        assert read_shared_artwork(revealed["card"]["artwork_path"], user_id="player") == original["artwork_path"]
        stored = await db.cards.find_one({"id": card_id})
        assert stored["created_at"] == acquired and stored["version"] == 1
        assert len(db.cards.rows) == 2
        # Reopening either old link cannot overwrite subsequent player edits.
        await db.cards.update_one({"id": card_id}, {"$set": {"name": "Il mio anello", "version": 2}})
        again = await reveal_mystery(release, Response(), user=player, db=db)
        assert again["already_received"] and again["card"]["name"] == "Il mio anello"
        old = await claim_mystery(claim, Response(), user=player, db=db)
        assert old["already_received"] and old["card"]["name"] == "Il mio anello"
        assert len(db.cards.rows) == 2 and len(db.files.rows) == 1

    asyncio.run(run())
