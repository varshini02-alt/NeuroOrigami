from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId
from app.schemas.step_schema import StepCreateRequest, StepUpdateRequest, StepPublic
from app.database.mongo import get_db
from app.auth.dependencies import require_admin

router = APIRouter(prefix="/api", tags=["steps"])


def _to_public(doc) -> StepPublic:
    return StepPublic(
        id=str(doc["_id"]),
        origami_id=doc["origami_id"],
        step_number=doc["step_number"],
        title=doc["title"],
        description=doc["description"],
        video_path=doc.get("video_path"),
        image_path=doc.get("image_path"),
        audio_en=doc.get("audio_en"),
    )


@router.get("/origami/{origami_id}/steps", response_model=list[StepPublic])
async def list_steps(origami_id: str):
    db = get_db()
    docs = await db.steps.find({"origami_id": origami_id}).sort("step_number", 1).to_list(length=100)
    return [_to_public(d) for d in docs]


@router.post("/origami/{origami_id}/steps", response_model=StepPublic, status_code=201)
async def create_step(origami_id: str, payload: StepCreateRequest, admin=Depends(require_admin)):
    db = get_db()
    doc = payload.model_dump()
    doc["origami_id"] = origami_id
    result = await db.steps.insert_one(doc)
    doc["_id"] = result.inserted_id
    return _to_public(doc)


@router.put("/steps/{step_id}", response_model=StepPublic)
async def update_step(step_id: str, payload: StepUpdateRequest, admin=Depends(require_admin)):
    db = get_db()
    updates = {k: v for k, v in payload.model_dump().items() if v is not None}
    await db.steps.update_one({"_id": ObjectId(step_id)}, {"$set": updates})
    doc = await db.steps.find_one({"_id": ObjectId(step_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Step not found.")
    return _to_public(doc)


@router.delete("/steps/{step_id}", status_code=204)
async def delete_step(step_id: str, admin=Depends(require_admin)):
    db = get_db()
    await db.steps.delete_one({"_id": ObjectId(step_id)})
    return None
