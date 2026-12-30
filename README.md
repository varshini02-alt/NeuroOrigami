# NeuroOrigami: AI Learning Assistant

An AI-powered learning assistant that teaches origami step-by-step, with real-time
fold-step recognition, hand tracking, and facial engagement support -- built primarily
for neurodivergent learners who benefit from calm, adaptive, self-paced instruction.

**Current scope: English only.** The database schema includes fields for Kannada,
Hindi, Telugu, and Tamil audio (`audio_kn`, `audio_hi`, `audio_te`, `audio_ta` on the
`steps` collection) so adding them later is a data/content task, not a re-architecture --
but no other-language audio or UI strings are implemented in this build.

## Honesty note on AI models

Per this project's own requirements, nothing here fakes AI output:
- **MediaPipe Hands** and **DeepFace** are pretrained and fully functional as soon as
  their packages are installed -- no training step needed.
- **MobileNetV2 fold-step recognition** requires YOU to train it on a real dataset
  (see "Training the fold-step model" below). Until a trained model file exists, the
  app honestly reports `"model not trained yet"` instead of a fabricated prediction.

## Features

- Role-based auth (student / admin) with JWT and hashed passwords
- Student flow: dashboard -> difficulty -> origami intro -> live AI learning session -> final report
- Real-time webcam processing via WebSocket: hand tracking every frame, fold
  classification and engagement analysis on a throttled interval to stay responsive on CPU
- Adaptive learning engine: repeats steps, slows video (1x -> 0.75x -> 0.5x), and gives
  supportive (never clinical) feedback based on fold correctness, hand alignment, and
  facial engagement signals
- Admin dashboard: overview metrics, origami/step management API, AI model analytics
  (reports real evaluation metrics once you've run the evaluation script, or an honest
  "not evaluated yet" message)
- Session data stores only derived results (fold status, attempts, engagement state) --
  raw webcam video is never persisted to disk or database
- Complete ML pipeline: frame extraction, preprocessing, MobileNetV2 transfer-learning
  training script, evaluation script (accuracy/precision/recall/F1/confusion matrix)

## Technology stack

Frontend: React (Vite), React Router, Axios
Backend: FastAPI, Motor (async MongoDB), JWT auth, WebSockets
Database: MongoDB
AI/ML: MobileNetV2 (TensorFlow/Keras), MediaPipe Hands, DeepFace, OpenCV, scikit-learn

## Project structure

```
NeuroOrigami/
├── frontend/        React app (pages, routing, API service layer)
├── backend/         FastAPI app (auth, routes, AI modules, adaptive engine)
├── ml/              Dataset folders, preprocessing, training, evaluation, inference
├── media/           Origami videos/images and audio files (add your own)
├── scripts/         Database setup and seed scripts
├── .env.example     Copy to .env and fill in real values
└── MANUAL_TESTING_CHECKLIST.md
```

## Prerequisites

- Python 3.10+
- Node.js 18+
- MongoDB running locally or a connection string to a hosted instance
- A webcam (for the live learning session)

## Installation

### 1. Environment variables

```
cp .env.example .env
```

Edit `.env`: at minimum set `MONGODB_URI` and generate a real `JWT_SECRET`:

```
python -c "import secrets; print(secrets.token_hex(32))"
```

### 2. Backend

```
cd backend
python -m venv venv
```

Activate it:
- Windows: `venv\Scripts\activate`
- macOS/Linux: `source venv/bin/activate`

```
pip install -r requirements.txt
```

### 3. Database setup and seed data

From the project root (with the backend venv still active):

```
python scripts/setup_database.py
python scripts/seed_database.py
```

This creates indexes and inserts demo origami content (Tulip, Boat, Butterfly, Frog)
with placeholder step text. Add real videos/images/audio via the admin panel or by
editing `scripts/seed_database.py` and the `media/` folder.

### 4. Run the backend

```
cd backend
uvicorn app.main:app --reload
```

API at http://localhost:8000, interactive docs at http://localhost:8000/docs.

### 5. Frontend

In a new terminal:

```
cd frontend
npm install
npm run dev
```

App at http://localhost:5173.

### 6. Create your first admin account

There's no seeded admin account (we don't fabricate credentials for you). Register one
via the API directly:

```
curl -X POST http://localhost:8000/api/auth/admin/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Admin","admin_id":"admin1","email":"admin@example.com","password":"changeme123","confirm_password":"changeme123"}'
```

Then log in at http://localhost:5173/admin/login.

## Dataset preparation and model training

The fold-step recognition model needs real images of people performing each fold --
see `ml/dataset/README.md` for the full data-collection guide. Summary:

```
# 1. Record short videos of each step, then extract frames:
cd ml/preprocessing
python extract_frames.py --video path/to/video.mp4 --output ../dataset/dataset_raw/tulip/step_1/correct

# 2. Flatten into per-class folders:
python preprocess_images.py

# 3. Train:
cd ../training
python train_mobilenet.py --epochs 15

# 4. Evaluate against a separate held-out test set:
cd ../evaluation
python evaluate_model.py --model ../saved_models/mobilenet_fold_classifier.h5 \
  --labels ../saved_models/class_labels.json --test_dir ../dataset/dataset_flat_test
```

Trained weights land in `ml/saved_models/` where the backend automatically picks them
up (restart the backend after training).

## Running tests

```
cd backend
pytest
```

For the full webcam/UI flow, use `MANUAL_TESTING_CHECKLIST.md` -- webcam and model
behavior can't be meaningfully unit-tested without a real camera and dataset.

## Troubleshooting

- **"Database not initialized" error on startup**: MongoDB isn't reachable at
  `MONGODB_URI`. Check it's running and the connection string is correct.
- **Fold status always shows "model not trained"**: expected until you complete the
  training pipeline above -- this is intentional, not a bug.
- **Engagement always shows "No face detected"**: check webcam lighting and that your
  face is in frame; DeepFace requires a reasonably clear, front-facing view.
- **CORS errors in the browser console**: confirm `FRONTEND_URL` in `.env` matches the
  URL you're actually loading the frontend from.
