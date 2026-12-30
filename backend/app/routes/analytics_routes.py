"""
Analytics endpoints. These aggregate REAL stored session/step data --
never synthetic numbers. If there is no data yet, counts/averages come back as
zero/null rather than a plausible-looking fake figure.
"""
import csv
import io
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from bson import ObjectId
from bson.errors import InvalidId
from app.database.mongo import get_db
from app.auth.dependencies import get_current_user, require_admin

router = APIRouter(prefix="/api/analytics", tags=["analytics"])


@router.get("/user")
async def user_analytics(current_user: dict = Depends(get_current_user)):
    db = get_db()
    sessions = await db.learning_sessions.find({"user_id": current_user["_id"]}).to_list(length=200)
    completed = [s for s in sessions if s["status"] == "completed"]
    accuracies = [s["fold_accuracy"] for s in completed if s.get("fold_accuracy") is not None]

    return {
        "sessions_completed": len(completed),
        "average_fold_accuracy": round(sum(accuracies) / len(accuracies), 1) if accuracies else None,
        "total_attempts": sum(s.get("total_attempts", 0) for s in sessions),
        "total_time_seconds": sum(s.get("total_time", 0) for s in sessions),
    }


@router.get("/admin")
async def admin_analytics(admin: dict = Depends(require_admin)):
    db = get_db()
    total_users = await db.users.count_documents({})
    total_sessions = await db.learning_sessions.count_documents({})
    completed_sessions = await db.learning_sessions.count_documents({"status": "completed"})

    completed_docs = await db.learning_sessions.find({"status": "completed"}).to_list(length=1000)
    accuracies = [d["fold_accuracy"] for d in completed_docs if d.get("fold_accuracy") is not None]
    avg_accuracy = round(sum(accuracies) / len(accuracies), 1) if accuracies else None

    pipeline = [
        {"$group": {"_id": "$origami_id", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    popularity = await db.learning_sessions.aggregate(pipeline).to_list(length=20)

    return {
        "total_users": total_users,
        "total_sessions": total_sessions,
        "completed_sessions": completed_sessions,
        "average_fold_accuracy": avg_accuracy,
        "origami_popularity": popularity,
    }


@router.get("/ai")
async def ai_model_analytics(admin: dict = Depends(require_admin)):
    """
    Returns real evaluation metrics IF ml/evaluation/evaluate_model.py has been run and
    written a results file. Otherwise reports that no evaluation has been run yet --
    never a placeholder accuracy number.
    """
    import os, json
    results_path = os.getenv("MODEL_EVAL_RESULTS_PATH", "../ml/evaluation/results/latest_metrics.json")
    if not os.path.exists(results_path):
        return {
            "status": "not_evaluated",
            "message": (
                "No model evaluation results found yet. Run "
                "ml/evaluation/evaluate_model.py against a trained model and a labeled "
                "test set to generate real metrics."
            ),
        }
    with open(results_path) as f:
        return {"status": "ok", "metrics": json.load(f)}


@router.get("/admin/export/system")
async def export_system_report_csv(admin: dict = Depends(require_admin)):
    """
    Overall system report: one row per completed session, joined with the student's
    name/email and the origami name. Every value here is pulled live from MongoDB --
    if no sessions have been completed yet, this exports a header-only CSV, not
    fabricated rows.
    """
    db = get_db()
    sessions = await db.learning_sessions.find({"status": "completed"}).sort("end_time", -1).to_list(length=5000)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "session_id", "student_name", "student_email", "origami_name", "difficulty",
        "steps_completed", "total_steps", "fold_accuracy_pct", "total_attempts",
        "correct_attempts", "incorrect_attempts", "total_time_seconds",
        "most_difficult_step", "start_time", "end_time",
    ])

    for s in sessions:
        user = await db.users.find_one({"_id": ObjectId(s["user_id"])}) if s.get("user_id") else None
        try:
            origami = await db.origamis.find_one({"_id": ObjectId(s["origami_id"])}) if s.get("origami_id") else None
        except InvalidId:
            origami = None

        writer.writerow([
            str(s["_id"]),
            user["name"] if user else "unknown",
            user["email"] if user else "unknown",
            origami["name"] if origami else "unknown",
            origami["difficulty"] if origami else "unknown",
            s.get("completed_steps", 0),
            s.get("total_steps", ""),
            s.get("fold_accuracy", ""),
            s.get("total_attempts", 0),
            s.get("correct_attempts", 0),
            s.get("incorrect_attempts", 0),
            s.get("total_time", ""),
            ",".join(str(x) for x in s.get("difficult_steps", [])),
            s["start_time"].isoformat() if s.get("start_time") else "",
            s["end_time"].isoformat() if s.get("end_time") else "",
        ])

    output.seek(0)
    filename = f"neuroorigami_system_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/admin/export/student/{user_id}")
async def export_student_report_csv(user_id: str, admin: dict = Depends(require_admin)):
    """Individual student report: every session (completed or not) for one student."""
    db = get_db()
    try:
        user = await db.users.find_one({"_id": ObjectId(user_id)})
    except InvalidId:
        raise HTTPException(status_code=400, detail="Invalid user id.")
    if not user:
        raise HTTPException(status_code=404, detail="User not found.")

    sessions = await db.learning_sessions.find({"user_id": user_id}).sort("start_time", -1).to_list(length=500)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "session_id", "origami_name", "status", "steps_completed", "total_steps",
        "fold_accuracy_pct", "total_attempts", "correct_attempts", "incorrect_attempts",
        "total_time_seconds", "start_time", "end_time",
    ])

    for s in sessions:
        try:
            origami = await db.origamis.find_one({"_id": ObjectId(s["origami_id"])}) if s.get("origami_id") else None
        except InvalidId:
            origami = None

        writer.writerow([
            str(s["_id"]),
            origami["name"] if origami else "unknown",
            s.get("status"),
            s.get("completed_steps", 0),
            s.get("total_steps", ""),
            s.get("fold_accuracy", ""),
            s.get("total_attempts", 0),
            s.get("correct_attempts", 0),
            s.get("incorrect_attempts", 0),
            s.get("total_time", ""),
            s["start_time"].isoformat() if s.get("start_time") else "",
            s["end_time"].isoformat() if s.get("end_time") else "",
        ])

    output.seek(0)
    safe_name = user["name"].replace(" ", "_")
    filename = f"neuroorigami_report_{safe_name}_{datetime.utcnow().strftime('%Y%m%d')}.csv"
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )