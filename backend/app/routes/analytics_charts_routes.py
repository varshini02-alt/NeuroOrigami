"""
Extra analytics endpoint for the admin dashboard's session & engagement charts.
Everything here aggregates REAL stored data -- if there's none, it returns empty
lists/zeros rather than fabricated numbers.

Add this router to your app: in backend/app/main.py add
    from app.routes import analytics_charts_routes
    app.include_router(analytics_charts_routes.router)
"""
from collections import Counter, defaultdict
from datetime import datetime
from fastapi import APIRouter, Depends
from app.database.mongo import get_db
from app.auth.dependencies import require_admin

router = APIRouter(prefix="/api/analytics", tags=["analytics-charts"])


@router.get("/charts/sessions")
async def session_charts(admin: dict = Depends(require_admin)):
    """
    Returns data for: sessions over time, completed vs incomplete, origami popularity,
    avg steps completed, and step-completion overview.
    """
    db = get_db()
    sessions = await db.learning_sessions.find({}).to_list(length=5000)

    # --- Sessions over time (by day) ---
    by_day = defaultdict(lambda: {"total": 0, "completed": 0})
    for s in sessions:
        start = s.get("start_time")
        if not start:
            continue
        day = start.strftime("%Y-%m-%d") if isinstance(start, datetime) else str(start)[:10]
        by_day[day]["total"] += 1
        if s.get("status") == "completed":
            by_day[day]["completed"] += 1
    sessions_over_time = [
        {"date": d, "total": v["total"], "completed": v["completed"]}
        for d, v in sorted(by_day.items())
    ]

    # --- Completed vs incomplete ---
    completed = sum(1 for s in sessions if s.get("status") == "completed")
    incomplete = len(sessions) - completed

    # --- Origami popularity (resolve names) ---
    origami_counter = Counter(s.get("origami_id") for s in sessions if s.get("origami_id"))
    popularity = []
    for oid, count in origami_counter.most_common():
        try:
            from bson import ObjectId
            o = await db.origamis.find_one({"_id": ObjectId(oid)})
            name = o["name"] if o else "Unknown"
        except Exception:
            name = "Unknown"
        popularity.append({"name": name, "count": count})

    # --- Avg steps completed per session ---
    steps_vals = [s.get("completed_steps", 0) for s in sessions]
    avg_steps = round(sum(steps_vals) / len(steps_vals), 1) if steps_vals else 0

    # --- Avg session duration (minutes), completed sessions only ---
    durations = [s.get("total_time", 0) for s in sessions if s.get("status") == "completed" and s.get("total_time")]
    avg_duration_min = round((sum(durations) / len(durations)) / 60, 1) if durations else 0

    return {
        "sessions_over_time": sessions_over_time,
        "completed_vs_incomplete": {"completed": completed, "incomplete": incomplete},
        "origami_popularity": popularity,
        "avg_steps_completed": avg_steps,
        "avg_session_duration_min": avg_duration_min,
        "total_sessions": len(sessions),
    }


@router.get("/charts/engagement")
async def engagement_charts(admin: dict = Depends(require_admin)):
    """
    Returns engagement-state distribution from stored engagement_records (or from
    step_results' engagement_status if that's where you store it). Empty if none.
    """
    db = get_db()

    # Try engagement_records first; fall back to step_results engagement_status.
    records = await db.engagement_records.find({}).to_list(length=10000)
    states = [r.get("engagement_status") or r.get("engagement_state") for r in records]

    if not states:
        step_results = await db.step_results.find({}).to_list(length=10000)
        states = [r.get("engagement_status") for r in step_results if r.get("engagement_status")]

    dist = Counter(s for s in states if s)
    distribution = [{"state": k, "count": v} for k, v in dist.most_common()]

    return {
        "engagement_distribution": distribution,
        "total_records": sum(dist.values()),
    }