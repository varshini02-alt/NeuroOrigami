"""
NeuroOrigami backend entrypoint.
Run with: uvicorn app.main:app --reload   (from inside the backend/ directory)
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from app.database.mongo import connect_to_mongo, close_mongo_connection
from app.utils.config import settings
from app.routes import analytics_charts_routes

from app.routes import auth_routes, user_routes, origami_routes, step_routes, session_routes, analytics_routes
from app.websocket import session_ws

app = FastAPI(title="NeuroOrigami API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def on_startup():
    await connect_to_mongo()
    # Serve step videos/images/audio uploaded via the admin panel. MEDIA_ROOT is
    # created if missing so a fresh checkout doesn't crash on startup before any
    # files have been added.
    os.makedirs(settings.MEDIA_ROOT, exist_ok=True)
    app.mount("/media", StaticFiles(directory=settings.MEDIA_ROOT), name="media")


@app.on_event("shutdown")
async def on_shutdown():
    await close_mongo_connection()


@app.get("/api/health")
async def health_check():
    return {"status": "ok", "service": "NeuroOrigami API"}


app.include_router(auth_routes.router)
app.include_router(user_routes.router)
app.include_router(origami_routes.router)
app.include_router(step_routes.router)
app.include_router(session_routes.router)
app.include_router(analytics_routes.router)
app.include_router(session_ws.router)
app.include_router(analytics_charts_routes.router)