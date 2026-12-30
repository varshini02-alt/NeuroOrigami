"""
Real-time AI communication channel for an active learning session.

Design (per project spec section 27): the browser captures webcam frames and sends
them over this WebSocket as base64 JPEG. We do NOT persist these frames to disk --
they are decoded, processed in memory, and discarded. Only derived results
(fold status, hand alignment, engagement state) are ever written to MongoDB, and only
when the frontend explicitly submits a step result via the REST endpoint.

To keep the UI responsive on a normal laptop CPU, the three models run at different
cadences:
  - hand tracking: every frame (cheap)
  - fold classification: every FOLD_CLASSIFICATION_INTERVAL frames
  - engagement analysis: every ENGAGEMENT_ANALYSIS_INTERVAL frames (most expensive)

IMPORTANT: MediaPipe/DeepFace/TensorFlow calls are synchronous, CPU-bound Python --
calling them directly inside this async function would block FastAPI's single event
loop, freezing every other request (including unrelated ones like admin analytics)
for as long as inference takes. Each call below is offloaded to a worker thread via
run_in_executor so the event loop stays free to serve other requests concurrently.
"""
import asyncio
import base64
import numpy as np
import cv2
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import WebSocket, WebSocketDisconnect, APIRouter
from app.ai.mediapipe_hands import HandTracker
from app.ai.deepface_engagement import EngagementAnalyzer
from app.ai.mobilenet_inference import fold_classifier
from app.database.mongo import get_db
from app.utils.config import settings

router = APIRouter()


def _decode_frame(base64_jpeg: str) -> np.ndarray:
    img_bytes = base64.b64decode(base64_jpeg.split(",")[-1])
    arr = np.frombuffer(img_bytes, dtype=np.uint8)
    return cv2.imdecode(arr, cv2.IMREAD_COLOR)


async def _lookup_origami_name(session_id: str) -> str | None:
    """
    Looked up once when the connection opens (not per-frame) so fold classification
    can be restricted to the correct origami's classes -- see the origami-awareness
    note in mobilenet_inference.py for why this matters.
    """
    try:
        db = get_db()
        session = await db.learning_sessions.find_one({"_id": ObjectId(session_id)})
        if not session:
            return None
        origami = await db.origamis.find_one({"_id": ObjectId(session["origami_id"])})
        return origami["name"] if origami else None
    except (InvalidId, RuntimeError):
        # InvalidId: malformed session_id in the URL. RuntimeError: DB not initialized
        # (shouldn't happen in practice, but fail soft rather than crashing the socket).
        return None


@router.websocket("/ws/sessions/{session_id}")
async def session_websocket(websocket: WebSocket, session_id: str):
    await websocket.accept()

    hand_tracker = HandTracker()
    engagement_analyzer = EngagementAnalyzer()
    frame_count = 0
    loop = asyncio.get_event_loop()
    origami_name = await _lookup_origami_name(session_id)

    try:
        while True:
            payload = await websocket.receive_json()
            frame_b64 = payload.get("frame")
            expected_region = payload.get("expected_region")  # optional per-step ROI

            if not frame_b64:
                await websocket.send_json({"error": "No frame provided."})
                continue

            try:
                frame = _decode_frame(frame_b64)
            except Exception:
                await websocket.send_json({"error": "Could not decode frame."})
                continue

            frame_count += 1
            response = {"frame_index": frame_count}

            # --- Hand tracking: every frame, offloaded to a worker thread ---
            hand_result = await loop.run_in_executor(None, hand_tracker.process_frame, frame)
            response["hand_detected"] = hand_result["hand_detected"]
            response["hand_alignment"] = hand_tracker.assess_alignment(hand_result, expected_region)

            # --- Fold classification: throttled, offloaded to a worker thread.
            # origami_name is passed so the classifier only ever considers classes
            # belonging to THIS origami, and honestly reports if none exist yet. ---
            if frame_count % settings.FOLD_CLASSIFICATION_INTERVAL == 0:
                fold_result = await loop.run_in_executor(
                    None, fold_classifier.predict, frame, origami_name
                )
                response["fold"] = fold_result

            # --- Engagement analysis: throttled, most expensive, offloaded too ---
            if frame_count % settings.ENGAGEMENT_ANALYSIS_INTERVAL == 0:
                engagement_result = await loop.run_in_executor(
                    None, engagement_analyzer.analyze_frame, frame
                )
                response["engagement"] = engagement_result

            await websocket.send_json(response)

    except WebSocketDisconnect:
        hand_tracker.close()