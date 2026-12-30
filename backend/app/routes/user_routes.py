from fastapi import APIRouter, Depends, HTTPException, Query
from bson import ObjectId
from bson.errors import InvalidId
from app.auth.dependencies import get_current_user, require_admin
from app.database.mongo import get_db

router = APIRouter(prefix="/api/users", tags=["users"])


async def _compute_progress(db, user_id: str) -> dict:
    """Shared by both the student's own /progress view and the admin per-user view,
    so the two can never silently disagree."""
    sessions = await db.learning_sessions.find({"user_id": user_id}).to_list(length=200)

    completed = [s for s in sessions if s.get("status") == "completed"]
    total_steps_completed = sum(s.get("completed_steps", 0) for s in sessions)
    total_time = sum(s.get("total_time", 0) for s in sessions)

    accuracies = [s["fold_accuracy"] for s in completed if s.get("fold_accuracy") is not None]
    avg_accuracy = round(sum(accuracies) / len(accuracies), 2) if accuracies else None

    return {
        "origami_completed": len(completed),
        "steps_completed": total_steps_completed,
        "fold_accuracy": avg_accuracy,
        "total_learning_time_seconds": total_time,
        "sessions": len(sessions),
    }


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    return {
        "id": current_user["_id"],
        "name": current_user["name"],
        "email": current_user["email"],
        "role": current_user["role"],
        "preferred_language": current_user.get("preferred_language", "en"),
    }


@router.get("/progress")
async def get_progress(current_user: dict = Depends(get_current_user)):
    db = get_db()
    return await _compute_progress(db, current_user["_id"])


@router.get("/admin/all")
async def list_users_for_admin(search: str | None = Query(default=None), admin=Depends(require_admin)):
    """
    Lists real registered students, each with a live session count -- not a static
    field, since a user's session count changes as they use the app. `search` matches
    against name or email (case-insensitive, partial match).
    """
    db = get_db()
    query = {}
    if search:
        query = {"$or": [
            {"name": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
        ]}

    users = await db.users.find(query).sort("created_at", -1).to_list(length=500)
    results = []
    for u in users:
        user_id = str(u["_id"])
        session_count = await db.learning_sessions.count_documents({"user_id": user_id})
        results.append({
            "id": user_id,
            "name": u["name"],
            "email": u["email"],
            "created_at": u["created_at"].isoformat() if u.get("created_at") else None,
            "session_count": session_count,
        })
    return results


@router.get("/admin/{user_id}/progress")
async def get_user_progress_for_admin(user_id: str, admin=Depends(require_admin)):
    db = get_db()
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid user id.")
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    progress = await _compute_progress(db, user_id)
    sessions = await db.learning_sessions.find({"user_id": user_id}).sort("start_time", -1).to_list(length=50)
    for s in sessions:
        s["_id"] = str(s["_id"])
        s["start_time"] = s["start_time"].isoformat() if s.get("start_time") else None
        s["end_time"] = s["end_time"].isoformat() if s.get("end_time") else None

    return {
        "user": {"id": user_id, "name": user["name"], "email": user["email"]},
        "progress": progress,
        "sessions": sessions,
    }