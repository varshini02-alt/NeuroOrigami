from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId
from bson.errors import InvalidId
from app.schemas.origami_schema import OrigamiCreateRequest, OrigamiUpdateRequest, OrigamiPublic
from app.database.mongo import get_db
from app.auth.dependencies import require_admin
 
router = APIRouter(prefix="/api/origami", tags=["origami"])
 
 
def _to_public(doc) -> OrigamiPublic:
    return OrigamiPublic(
        id=str(doc["_id"]),
        name=doc["name"],
        difficulty=doc["difficulty"],
        description=doc["description"],
        number_of_steps=doc["number_of_steps"],
        estimated_minutes=doc.get("estimated_minutes", 10),
        image_path=doc.get("image_path"),
        status=doc.get("status", "draft"),
    )
 
 
@router.get("", response_model=list[OrigamiPublic])
async def list_origami(difficulty: str | None = None):
    db = get_db()
    query = {"status": "published"}
    if difficulty:
        query["difficulty"] = difficulty
    docs = await db.origamis.find(query).to_list(length=100)
    return [_to_public(d) for d in docs]
 
 
@router.get("/admin/all", response_model=list[OrigamiPublic])
async def list_all_origami_for_admin(admin=Depends(require_admin)):
    """
    Unlike GET /api/origami (student-facing, published only), this returns every
    origami regardless of status, so admins can see and edit drafts.
    """
    db = get_db()
    docs = await db.origamis.find({}).to_list(length=200)
    return [_to_public(d) for d in docs]
 
 
@router.get("/{origami_id}", response_model=OrigamiPublic)
async def get_origami(origami_id: str):
    db = get_db()
    try:
        doc = await db.origamis.find_one({"_id": ObjectId(origami_id)})
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid origami id.")
    if not doc:
        raise HTTPException(status_code=404, detail="Origami not found.")
    return _to_public(doc)
 
 
@router.post("", response_model=OrigamiPublic, status_code=201)
async def create_origami(payload: OrigamiCreateRequest, admin=Depends(require_admin)):
    db = get_db()
    doc = payload.model_dump()
    doc["image_path"] = None
    result = await db.origamis.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _to_public(doc)
 
 
@router.put("/{origami_id}", response_model=OrigamiPublic)
async def update_origami(origami_id: str, payload: OrigamiUpdateRequest, admin=Depends(require_admin)):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update.")
    await db.origamis.update_one({"_id": ObjectId(origami_id)}, {"$set": updates})
    doc = await db.origamis.find_one({"_id": ObjectId(origami_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Origami not found.")
    return _to_public(doc)
 
 
@router.delete("/{origami_id}", status_code=204)
async def delete_origami(origami_id: str, admin=Depends(require_admin)):
    db = get_db()
    await db.origamis.delete_one({"_id": ObjectId(origami_id)})
    await db.steps.delete_many({"origami_id": origami_id})
    return None
 