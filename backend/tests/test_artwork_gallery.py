import asyncio
from types import SimpleNamespace
from core.db import MemoryCollection
from routers.media import list_artworks
from schemas.users import User

def test_gallery_is_private_paginated_and_keeps_unlinked_images():
    db = SimpleNamespace(files=MemoryCollection(), cards=MemoryCollection())
    async def run():
        for i, owner, deleted in [(1,"a",False),(2,"a",False),(3,"b",False),(4,"a",True)]:
            await db.files.insert_one({"id":str(i),"user_id":owner,"is_deleted":deleted,"storage_path":f"artwork/{owner}/{i}.png","content_type":"image/png","created_at":f"2026-11-{i:02}","original_filename":"generated.png"})
        await db.cards.insert_one({"id":"c","user_id":"a","artwork_path":"artwork/a/1.png","name":"Hadozee"})
        await db.cards.insert_one({"id":"other","user_id":"b","artwork_path":"artwork/a/2.png","name":"Private"})
        user=User(user_id="a",email="a@example.com",name="A")
        page=await list_artworks(offset=0,limit=1,user=user,db=db)
        assert [x["id"] for x in page["items"]]==["2"]
        assert page["items"][0]["card_name"]==""
        assert page["next_offset"]==1
        page2=await list_artworks(offset=1,limit=1,user=user,db=db)
        assert page2["items"][0]["card_name"]=="Hadozee"
        assert page2["next_offset"] is None
        assert "user_id" not in page2["items"][0]
    asyncio.run(run())
