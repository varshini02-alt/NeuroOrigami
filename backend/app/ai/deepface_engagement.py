"""
Facial-expression based engagement/possible-fatigue signal using DeepFace.

IMPORTANT (per project requirements): this module NEVER makes a medical/clinical claim.
It maps raw emotion predictions to plain, supportive learning-support language such as
"possible low engagement" -- never "you are fatigued" or any diagnostic phrasing.

DeepFace's underlying models are pretrained (not something we train ourselves), so this
module is genuinely functional as soon as the `deepface` package and its model weights
(auto-downloaded on first use) are available. It requires an actual face frame; it does
not fabricate an emotion when no face is present.
"""
from collections import deque
from deepface import DeepFace
import numpy as np

# Emotions DeepFace can return, mapped to learning-support states.
# This mapping is a design decision, not a clinical instrument.
_EMOTION_TO_STATE = {
    "happy": "positive_engagement",
    "neutral": "normal_engagement",
    "surprise": "normal_engagement",
    "sad": "possible_low_engagement",
    "fear": "possible_low_engagement",
    "disgust": "possible_frustration",
    "angry": "possible_frustration",
}

_STATE_TO_MESSAGE = {
    "positive_engagement": "You're doing great -- keep going at this pace.",
    "normal_engagement": "Looking good. Continue whenever you're ready.",
    "possible_low_engagement": "Take your time. There's no rush on this step.",
    "possible_frustration": "Let's try this step slowly, one fold at a time.",
}


class EngagementAnalyzer:
    def __init__(self, history_window: int = 5):
        # Smooths over a short rolling window so one odd frame doesn't flip the whole
        # session state -- a single frame of "angry" (which face models misfire on often)
        # should not immediately declare frustration.
        self._history: deque[str] = deque(maxlen=history_window)

    def analyze_frame(self, frame_bgr: np.ndarray) -> dict:
        """
        Returns:
        {
            "face_detected": bool,
            "emotion": str | None,          # raw DeepFace label, e.g. "neutral"
            "engagement_state": str | None, # one of _EMOTION_TO_STATE values
            "message": str | None,          # supportive, non-clinical wording
            "confidence": float | None
        }
        """
        try:
            result = DeepFace.analyze(
                img_path=frame_bgr,
                actions=["emotion"],
                enforce_detection=True,
                silent=True,
            )
        except ValueError:
            # DeepFace raises ValueError when enforce_detection=True and no face is found.
            return {
                "face_detected": False,
                "emotion": None,
                "engagement_state": None,
                "message": None,
                "confidence": None,
            }

        if isinstance(result, list):
            result = result[0]

        emotion_scores: dict = result["emotion"]
        dominant_emotion: str = result["dominant_emotion"]
        confidence = emotion_scores.get(dominant_emotion, 0.0) / 100.0

        state = _EMOTION_TO_STATE.get(dominant_emotion, "normal_engagement")
        self._history.append(state)
        smoothed_state = max(set(self._history), key=self._history.count)

        return {
            "face_detected": True,
            "emotion": dominant_emotion,
            "engagement_state": smoothed_state,
            "message": _STATE_TO_MESSAGE[smoothed_state],
            "confidence": round(confidence, 3),
        }
