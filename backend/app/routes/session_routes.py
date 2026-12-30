"""
Learning session lifecycle: start, submit a step result (which runs the adaptive
learning engine), and complete. This is where fold detection + hand tracking + facial
engagement results all come together per attempt.
"""
from fastapi import APIRouter, Depends, HTTPException
from bson import ObjectId
from datetime import datetime
from app.schemas.session_schema import (
    SessionCreateRequest, StepResultSubmit, AdaptiveFeedbackResponse,
)
from app.database.mongo import get_db
from app.auth.dependencies import get_current_user
from app.ai.adaptive_learning import decide, AdaptiveInput

router = APIRouter(prefix="/api/sessions", tags=["sessions"])


@router.post("", status_code=201)
async def create_session(payload: SessionCreateRequest, current_user: dict = Depends(get_current_user)):
    db = get_db()
    origami = await db.origamis.find_one({"_id": ObjectId(payload.origami_id)})
    if not origami:
        raise HTTPException(status_code=404, detail="Origami not found.")

    session_doc = {
        "user_id": current_user["_id"],
        "origami_id": payload.origami_id,
        "start_time": datetime.utcnow(),
        "end_time": None,
        "status": "in_progress",
        "completed_steps": 0,
        "total_steps": origami["number_of_steps"],
        "total_attempts": 0,
        "correct_attempts": 0,
        "incorrect_attempts": 0,
        "fold_accuracy": None,
        "difficult_steps": [],
        "total_time": 0,
    }
    result = await db.learning_sessions.insert_one(session_doc)
    return {"session_id": str(result.inserted_id), "total_steps": origami["number_of_steps"]}


@router.get("/active/mine")
async def get_my_active_session(current_user: dict = Depends(get_current_user)):
    """
    Returns the student's most recent in-progress session, if any, so the dashboard
    can offer a 'Continue learning' resume card. Registered BEFORE /{session_id}
    below so FastAPI doesn't try to parse 'active' as a session id.
    """
    db = get_db()
    session = await db.learning_sessions.find_one(
        {"user_id": current_user["_id"], "status": "in_progress"},
        sort=[("start_time", -1)],
    )
    if not session:
        return {"active_session": None}

    origami = await db.origamis.find_one({"_id": ObjectId(session["origami_id"])})
    return {
        "active_session": {
            "session_id": str(session["_id"]),
            "origami_id": session["origami_id"],
            "origami_name": origami["name"] if origami else "Unknown origami",
            "completed_steps": session.get("completed_steps", 0),
            "total_steps": session.get("total_steps"),
        }
    }


@router.get("/{session_id}")
async def get_session(session_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    doc = await db.learning_sessions.find_one({"_id": ObjectId(session_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Session not found.")
    doc["_id"] = str(doc["_id"])
    return doc


@router.post("/{session_id}/step-result", response_model=AdaptiveFeedbackResponse)
async def submit_step_result(
    session_id: str,
    payload: StepResultSubmit,
    current_user: dict = Depends(get_current_user),
):
    db = get_db()
    session = await db.learning_sessions.find_one({"_id": ObjectId(session_id)})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    # Count consecutive incorrect attempts on THIS step from prior step_results.
    prior_results = await db.step_results.find(
        {"session_id": session_id, "step_number": payload.step_number}
    ).sort("_id", -1).to_list(length=10)
    consecutive_incorrect = 0
    for r in prior_results:
        if r["result"] == "incorrect":
            consecutive_incorrect += 1
        else:
            break

    fold_status = "ok" if payload.result != "low_confidence" else "low_confidence"

    decision = decide(AdaptiveInput(
        current_step=payload.step_number,
        expected_step=payload.expected_step,
        detected_step=payload.detected_step,
        fold_status=fold_status,
        fold_confidence=payload.confidence,
        hand_alignment=payload.hand_alignment or "not_detected",
        engagement_state=payload.engagement_status,
        consecutive_incorrect_attempts=consecutive_incorrect,
        total_attempts_this_step=len(prior_results) + 1,
    ))

    # Persist the raw attempt record.
    await db.step_results.insert_one({
        "session_id": session_id,
        "step_number": payload.step_number,
        "expected_step": payload.expected_step,
        "detected_step": payload.detected_step,
        "confidence": payload.confidence,
        "result": payload.result,
        "mistake_type": payload.mistake_type,
        "time_taken": payload.time_taken_seconds,
        "created_at": datetime.utcnow(),
    })

    # Update session-level counters.
    inc_fields = {"total_attempts": 1}
    if payload.result == "correct":
        inc_fields["correct_attempts"] = 1
    elif payload.result == "incorrect":
        inc_fields["incorrect_attempts"] = 1

    updates = {"$inc": inc_fields}
    if decision.action == "continue" and payload.result == "correct":
        updates["$max"] = {"completed_steps": payload.step_number}

    await db.learning_sessions.update_one({"_id": ObjectId(session_id)}, updates)

    return AdaptiveFeedbackResponse(
        action=decision.action,
        playback_speed=decision.playback_speed,
        message=decision.message,
        encouragement=decision.encouragement,
    )


@router.post("/{session_id}/complete")
async def complete_session(session_id: str, current_user: dict = Depends(get_current_user)):
    db = get_db()
    session = await db.learning_sessions.find_one({"_id": ObjectId(session_id)})
    if not session:
        raise HTTPException(status_code=404, detail="Session not found.")

    end_time = datetime.utcnow()
    total_time = (end_time - session["start_time"]).total_seconds()

    total_attempts = session.get("total_attempts", 0)
    correct = session.get("correct_attempts", 0)
    fold_accuracy = round((correct / total_attempts) * 100, 1) if total_attempts > 0 else None

    # Identify the step with the most incorrect attempts for this session.
    pipeline = [
        {"$match": {"session_id": session_id, "result": "incorrect"}},
        {"$group": {"_id": "$step_number", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
        {"$limit": 1},
    ]
    difficult = await db.step_results.aggregate(pipeline).to_list(length=1)
    most_difficult_step = difficult[0]["_id"] if difficult else None

    await db.learning_sessions.update_one(
        {"_id": ObjectId(session_id)},
        {"$set": {
            "status": "completed",
            "end_time": end_time,
            "total_time": total_time,
            "fold_accuracy": fold_accuracy,
            "difficult_steps": [most_difficult_step] if most_difficult_step else [],
        }},
    )

    return {
        "status": "completed",
        "fold_accuracy": fold_accuracy,
        "total_time_seconds": total_time,
        "completed_steps": session.get("completed_steps", 0),
        "total_steps": session.get("total_steps"),
        "most_difficult_step": most_difficult_step,
    }