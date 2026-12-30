# Saved models

This folder is intentionally empty until you train a model.

After running `ml/training/train_mobilenet.py` on a real dataset, it will contain:
- `mobilenet_fold_classifier.h5` -- the trained weights
- `class_labels.json` -- index-to-class-name mapping

The backend (`backend/app/ai/mobilenet_inference.py`) looks for these exact filenames
at the path configured by `MOBILENET_MODEL_PATH` / `MOBILENET_LABELS_PATH` in your
`.env`. Until they exist, fold-step recognition endpoints will honestly report
`"status": "model_not_trained"` instead of a fabricated prediction.
