"""
MobileNetV2-based fold-step classifier -- inference side.

CRITICAL: this module does NOT fabricate predictions. If no trained model file exists
at settings.MOBILENET_MODEL_PATH, `predict()` returns an explicit "model_not_trained"
result rather than a random or fake class + confidence. See ml/training/train_mobilenet.py
for the real training pipeline that produces this file from your own dataset.

ORIGAMI-AWARENESS: the trained model is a single flat classifier across whatever classes
existed in the training data (e.g. only "boat_step_1".."boat_step_8" if only Boat was
recorded). Without guarding against this, a session for an origami the model was never
trained on (e.g. Tulip) would still get a confident-looking prediction, because argmax
always returns *something* even when none of the real options are relevant. `predict()`
therefore takes the current session's origami name and restricts its search to only that
origami's classes, returning an honest "not_trained_for_origami" status if none exist.
"""
import os
import json
import numpy as np
from app.utils.config import settings

_IMG_SIZE = (224, 224)


class FoldStepClassifier:
    def __init__(self):
        self._model = None
        self._labels: list[str] = []
        self._model_available = False
        self._load_if_present()

    def _load_if_present(self):
        model_path = settings.MOBILENET_MODEL_PATH
        labels_path = settings.MOBILENET_LABELS_PATH

        if not (os.path.exists(model_path) and os.path.exists(labels_path)):
            self._model_available = False
            return

        # Imported lazily so the backend can start even if tensorflow isn't installed yet
        # during early development (the rest of the API keeps working; only this feature
        # is unavailable).
        from tensorflow.keras.models import load_model

        self._model = load_model(model_path)
        with open(labels_path, "r") as f:
            self._labels = json.load(f)
        self._model_available = True

    @property
    def is_ready(self) -> bool:
        return self._model_available

    def _indices_for_origami(self, origami_name: str) -> list[int]:
        """
        Matches labels like "boat_step_3" (and "boat_step_3_incorrect", if present) to
        the given origami name. Matching is prefix-based and case-insensitive, so it
        stays correct regardless of how many steps/classes exist.
        """
        prefix = f"{origami_name.strip().lower()}_step"
        return [i for i, label in enumerate(self._labels) if label.lower().startswith(prefix)]

    def predict(self, frame_bgr: np.ndarray, origami_name: str | None = None) -> dict:
        """
        Args:
            frame_bgr: a single webcam frame.
            origami_name: the origami the CURRENT session is about (e.g. "boat"). When
                provided, predictions are restricted to that origami's classes only --
                critical for honesty once more than one origami exists in the training
                data, and to avoid ever returning a class from the wrong origami.

        Returns:
        {
            "status": "ok" | "model_not_trained" | "not_trained_for_origami" | "low_confidence",
            "predicted_class": str | None,   e.g. "tulip_step_3"
            "confidence": float | None,
            "message": str
        }
        """
        if not self._model_available:
            return {
                "status": "model_not_trained",
                "predicted_class": None,
                "confidence": None,
                "message": (
                    "Fold-step recognition model is not trained yet. Run "
                    "ml/training/train_mobilenet.py against a real dataset, then place "
                    "the resulting weights at the path set in MOBILENET_MODEL_PATH."
                ),
            }

        candidate_indices = list(range(len(self._labels)))
        if origami_name:
            candidate_indices = self._indices_for_origami(origami_name)
            if not candidate_indices:
                return {
                    "status": "not_trained_for_origami",
                    "predicted_class": None,
                    "confidence": None,
                    "message": (
                        f"Fold-step recognition hasn't been trained for {origami_name} yet "
                        "-- only the origami types included in the training dataset are "
                        "recognized. Use manual Next/Repeat controls for this session."
                    ),
                }

        import cv2
        img = cv2.resize(frame_bgr, _IMG_SIZE)
        img = img[:, :, ::-1].astype("float32") / 255.0  # BGR->RGB, normalize
        img = np.expand_dims(img, axis=0)

        preds = self._model.predict(img, verbose=0)[0]

        # Restrict the winning class to only this origami's candidate indices, rather
        # than a global argmax across every class the model has ever seen.
        top_idx = max(candidate_indices, key=lambda i: preds[i])
        confidence = float(preds[top_idx])
        predicted_class = self._labels[top_idx]

        if confidence < settings.FOLD_CONFIDENCE_THRESHOLD:
            return {
                "status": "low_confidence",
                "predicted_class": predicted_class,
                "confidence": round(confidence, 3),
                "message": "Please position the paper clearly and try again.",
            }

        return {
            "status": "ok",
            "predicted_class": predicted_class,
            "confidence": round(confidence, 3),
            "message": "Fold recognized.",
        }


# Singleton -- the model (if present) is loaded once at process start, not per-request.
fold_classifier = FoldStepClassifier()