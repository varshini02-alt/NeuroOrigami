# NeuroOrigami Backend

FastAPI + MongoDB backend for the NeuroOrigami learning assistant.

## Setup

```
cd backend
python -m venv venv
```

Activate the virtual environment:

- Windows: `venv\Scripts\activate`
- macOS/Linux: `source venv/bin/activate`

```
pip install -r requirements.txt
```

Copy the root `.env.example` to `.env` at the project root and fill in real values
(MongoDB URI, JWT secret at minimum).

## Run

```
uvicorn app.main:app --reload
```

The API will be available at http://localhost:8000. Interactive docs at
http://localhost:8000/docs.

## Notes on AI modules

- `app/ai/mediapipe_hands.py` and `app/ai/deepface_engagement.py` are fully functional
  as soon as their pip packages are installed -- no training required, they use
  pretrained models.
- `app/ai/mobilenet_inference.py` requires a trained model file. Until you train one
  (see `../ml/training/train_mobilenet.py`), fold-step recognition endpoints will
  honestly report `"status": "model_not_trained"` rather than a fake prediction.
