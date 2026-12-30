"""
Real-time hand tracking using MediaPipe Hands.

This module is genuinely functional: given a video frame (numpy array, BGR from OpenCV),
it returns actual detected landmark positions. It does not fake results.

Usage requires the `mediapipe` and `opencv-python` packages, and a real camera frame.
This module never fabricates landmarks when no hand is present -- it reports
hand_detected=False instead.
"""
import mediapipe as mp
import numpy as np

mp_hands = mp.solutions.hands


class HandTracker:
    def __init__(self, max_num_hands: int = 2, min_detection_confidence: float = 0.6):
        self._hands = mp_hands.Hands(
            static_image_mode=False,
            max_num_hands=max_num_hands,
            min_detection_confidence=min_detection_confidence,
            min_tracking_confidence=0.5,
        )

    def process_frame(self, frame_bgr: np.ndarray) -> dict:
        """
        Returns:
        {
            "hand_detected": bool,
            "num_hands": int,
            "landmarks": [ [ {x,y,z}, ... 21 points ... ], ... ] in normalized 0-1 coords,
            "bounding_boxes": [ {x_min,y_min,x_max,y_max}, ... ]
        }
        """
        rgb = frame_bgr[:, :, ::-1]  # BGR -> RGB, required by MediaPipe
        results = self._hands.process(rgb)

        if not results.multi_hand_landmarks:
            return {
                "hand_detected": False,
                "num_hands": 0,
                "landmarks": [],
                "bounding_boxes": [],
            }

        all_landmarks = []
        all_boxes = []
        for hand_landmarks in results.multi_hand_landmarks:
            points = [{"x": lm.x, "y": lm.y, "z": lm.z} for lm in hand_landmarks.landmark]
            xs = [p["x"] for p in points]
            ys = [p["y"] for p in points]
            all_landmarks.append(points)
            all_boxes.append({
                "x_min": min(xs), "x_max": max(xs),
                "y_min": min(ys), "y_max": max(ys),
            })

        return {
            "hand_detected": True,
            "num_hands": len(all_landmarks),
            "landmarks": all_landmarks,
            "bounding_boxes": all_boxes,
        }

    def assess_alignment(self, hand_result: dict, expected_region: dict | None = None) -> str:
        """
        Compares detected hand bounding box(es) against an expected working-area region
        (e.g. {"x_min":0.2,"x_max":0.8,"y_min":0.3,"y_max":0.9}) that the admin/step config
        can define per step. Returns "good", "poor", or "not_detected".

        This is intentionally simple (overlap-based) rather than a black box, so it can be
        explained and tuned per origami step without retraining anything.
        """
        if not hand_result["hand_detected"]:
            return "not_detected"
        if expected_region is None:
            return "good"

        box = hand_result["bounding_boxes"][0]
        overlap_x = max(0, min(box["x_max"], expected_region["x_max"]) - max(box["x_min"], expected_region["x_min"]))
        overlap_y = max(0, min(box["y_max"], expected_region["y_max"]) - max(box["y_min"], expected_region["y_min"]))
        hand_area = max((box["x_max"] - box["x_min"]) * (box["y_max"] - box["y_min"]), 1e-6)
        overlap_ratio = (overlap_x * overlap_y) / hand_area

        return "good" if overlap_ratio >= 0.5 else "poor"

    def close(self):
        self._hands.close()
