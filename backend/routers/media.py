import uuid

from fastapi import APIRouter, Depends, File, HTTPException, Query, Response, UploadFile

from core.auth import get_current_user
from core.config import MIME_TYPES
from core.db import get_db, get_object, SupabaseDatabase
from schemas.users import User
from services.media import save_file
from services.reward_tokens import SHARED_ART_PREFIX, read_shared_artwork

router = APIRouter()


@router.post("/upload")
async def upload(file: UploadFile = File(...), user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    ext = file.filename.rsplit(".", 1)[-1].lower() if file.filename and "." in file.filename else "png"
    content_type = MIME_TYPES.get(ext, file.content_type or "application/octet-stream")
    if not content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="Carica un file immagine valido")
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="L'immagine supera il limite di 10 MB")
    path = f"uploads/{user.user_id}/{uuid.uuid4()}.{ext}"
    return {"artwork_path": await save_file(path, data, content_type, user.user_id, file.filename, db=db)}


@router.get("/files/{path:path}")
async def download(path: str, user: User = Depends(get_current_user), db: SupabaseDatabase = Depends(get_db)):
    shared = path.startswith(SHARED_ART_PREFIX)
    if shared:
        path = read_shared_artwork(path, user_id=user.user_id)
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record or (not shared and record["user_id"] != user.user_id):
        raise HTTPException(status_code=404, detail="File non trovato")
    if shared and not str(record.get("content_type") or "").startswith("image/"):
        raise HTTPException(status_code=404, detail="File non trovato")
    return Response(content=get_object(path), media_type=record.get("content_type", "application/octet-stream"))

@router.get("/artworks")
async def list_artworks(
    offset: int = Query(0, ge=0),
    limit: int = Query(12, ge=1, le=24),
    user: User = Depends(get_current_user),
    db: SupabaseDatabase = Depends(get_db),
):
    """Private, paged index of existing file records; never download or copy blobs."""
    rows = await db.files.find({"user_id": user.user_id, "is_deleted": False}).select_fields(
        "id", "storage_path", "original_filename", "content_type", "created_at"
    ).sort("created_at", -1).sort("id", -1).to_list(limit + 1, offset=offset)
    page = [row for row in rows[:limit]
            if str(row.get("content_type") or "").startswith("image/")
            and str(row.get("storage_path") or "").startswith(
                (f"artwork/{user.user_id}/", f"uploads/{user.user_id}/"))]
    paths = [row["storage_path"] for row in page]
    titles = {}
    if paths:
        linked = await db.cards.find({"user_id": user.user_id, "artwork_path": {"$in": paths}}).select_fields(
            "id", "name", "artwork_path"
        ).sort("id", 1).to_list(100)
        for card in linked:
            if card.get("name"):
                titles.setdefault(card["artwork_path"], card["name"])
    return {
        "items": [{
            "id": row["id"], "artwork_path": row["storage_path"],
            "filename": row.get("original_filename") or "",
            "created_at": row.get("created_at"),
            "content_type": row.get("content_type"),
            "source": "generated" if row["storage_path"].startswith("artwork/") else "uploaded",
            "card_name": titles.get(row["storage_path"], ""),
        } for row in page],
        "next_offset": offset + limit if len(rows) > limit else None,
    }
