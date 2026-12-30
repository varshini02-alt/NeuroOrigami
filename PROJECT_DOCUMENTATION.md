# NeuroOrigami — Project Documentation

## 1. Purpose

NeuroOrigami teaches origami step-by-step to neurodivergent students through a calm,
adaptive, multi-modal learning experience: instructional video, live AI monitoring of
the learner's folding and engagement, and supportive (never clinical) feedback.

## 2. Architecture

```
React frontend (Vite)
      |  REST + WebSocket
      v
FastAPI backend
  ├── auth (JWT, bcrypt)
  ├── routes (origami, steps, sessions, analytics)
  ├── ai/
  │     ├── mediapipe_hands.py     -- real-time, pretrained, no training needed
  │     ├── deepface_engagement.py -- real-time, pretrained, no training needed
  │     ├── mobilenet_inference.py -- requires YOUR trained model (see ml/)
  │     └── adaptive_learning.py   -- pure decision logic, framework-free, unit tested
  └── websocket/session_ws.py      -- streams webcam frames in-memory, never persisted
      |
      v
MongoDB (users, admins, origamis, steps, learning_sessions, step_results)
```

## 3. Why frames are never persisted

Per the project's privacy requirement, webcam frames are decoded, processed, and
discarded within the WebSocket handler (`backend/app/websocket/session_ws.py`). Only
derived results -- a fold status string, a confidence number, an engagement label --
are ever written to the database, and only when the frontend explicitly calls the
step-result REST endpoint (not automatically per frame).

## 4. The adaptive learning engine's decision table

| Fold correct | Hand alignment | Engagement | Action |
|---|---|---|---|
| Yes | Good | Normal/positive | Continue |
| Yes | Good | Possible low engagement | Continue + gentle encouragement |
| Any | Any | Possible frustration | Slow down, supportive message |
| No | — | — | Repeat step, slow down (1x -> 0.75x -> 0.5x based on consecutive misses) |
| — | Not detected | — | Supportive message asking to reposition hands (not counted as a mistake) |
| — (model not trained) | — | — | Continue via manual controls; honest message shown |

Full logic and tests: `backend/app/ai/adaptive_learning.py`,
`backend/tests/test_adaptive_learning.py`.

## 5. Data model summary

See `backend/app/schemas/` for the exact Pydantic shapes. Key collections:
`users`, `admins`, `origamis`, `steps`, `learning_sessions`, `step_results`.
`step_results` stores one document per attempt (expected vs detected step, confidence,
result, timing) -- this is what the final report and admin analytics aggregate from.
No student performance numbers are ever hardcoded; if there's no session data yet,
analytics endpoints return zero/null, not a plausible-looking fake figure.

## 6. What's fully implemented vs what needs your input

**Fully implemented and real:**
- Auth, role protection, all CRUD routes, session lifecycle, adaptive engine, analytics
  aggregation, MediaPipe hand tracking, DeepFace engagement analysis, WebSocket
  real-time pipeline, full ML training/evaluation pipeline, tests.

**Needs your input to become "real" in production:**
- **Fold-step recognition accuracy**: needs a real dataset (your own recorded videos)
  run through the training pipeline in `ml/`.
- **Instructional videos/images/audio per step**: seeded with placeholder text only;
  add real files under `media/` and reference them via the admin panel or
  `scripts/seed_database.py`.
- **Kannada/Hindi/Telugu/Tamil**: schema fields exist (`audio_kn` etc.) but no content
  or UI strings are implemented yet, per your explicit request to scope to English first.

## 7. Extending to multiple languages later

1. Add translated instruction text and generate/record audio files per step per language.
2. Populate the existing `audio_kn`/`audio_hi`/`audio_te`/`audio_ta` fields via the
   admin step-management endpoints.
3. Add a language selector in the frontend (a dropdown component + a `lang` query
   param or user preference field -- `preferred_language` already exists on the user
   schema) that picks which audio field to play.
No backend schema changes are required -- this was designed in from the start.
