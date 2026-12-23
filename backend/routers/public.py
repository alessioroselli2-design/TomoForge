from fastapi import APIRouter, Depends, HTTPException, Response

from core.db import get_db, get_object, SupabaseDatabase
from services.reward_tokens import SHARED_ART_PREFIX, read_shared_artwork

router = APIRouter()


@router.get("/public/cards/{card_id}")
async def public_get_card(card_id: str, db: SupabaseDatabase = Depends(get_db)):
    card = await db.cards.find_one({"id": card_id})
    if not card:
        raise HTTPException(status_code=404, detail="Carta non trovata")
    public_fields = (
        "id", "type", "custom_type", "name", "description", "story", "language",
        "attributes", "artwork_path", "frame", "appearance", "back",
    )
    return {field: card[field] for field in public_fields if field in card}


@router.get("/public/files/{path:path}")
async def public_download(path: str, db: SupabaseDatabase = Depends(get_db)):
    shared = path.startswith(SHARED_ART_PREFIX)
    if shared:
        path = read_shared_artwork(path)
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record or (shared and not str(record.get("content_type") or "").startswith("image/")):
        raise HTTPException(status_code=404, detail="File non trovato")
    return Response(content=get_object(path), media_type=record.get("content_type", "application/octet-stream"))
