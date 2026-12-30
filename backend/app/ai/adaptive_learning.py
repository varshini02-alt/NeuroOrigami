"""
Adaptive Learning Engine.

Pure decision logic -- takes the current AI signals plus session history and decides
what should happen next. Deliberately framework-free (no DB or web calls in here) so it
can be unit tested in isolation. See backend/tests for test cases.
"""
from dataclasses import dataclass
from typing import Literal, Optional

Action = Literal["continue", "repeat_step", "slow_down", "supportive_message"]


@dataclass
class AdaptiveInput:
    current_step: int
    expected_step: int
    detected_step: Optional[int]
    fold_status: Literal["ok", "low_confidence", "model_not_trained"]
    fold_confidence: Optional[float]
    hand_alignment: Literal["good", "poor", "not_detected"]
    engagement_state: Optional[str]  # from deepface_engagement.py, e.g. "possible_frustration"
    consecutive_incorrect_attempts: int
    total_attempts_this_step: int


@dataclass
class AdaptiveOutput:
    action: Action
    playback_speed: float
    message: str
    encouragement: Optional[str] = None


# Deliberately gentle progression: 1x -> 0.75x -> 0.5x, never faster than 1x,
# and never below 0.5x (too slow becomes its own source of frustration).
_SPEED_BY_CONSECUTIVE_MISTAKES = {0: 1.0, 1: 0.75}


def _speed_for_mistakes(consecutive_incorrect: int) -> float:
    if consecutive_incorrect <= 0:
        return 1.0
    if consecutive_incorrect == 1:
        return 0.75
    return 0.5


def decide(inp: AdaptiveInput) -> AdaptiveOutput:
    is_correct_fold = (
        inp.fold_status == "ok" and inp.detected_step == inp.expected_step
    )

    # --- Camera / model quality issues take priority over pedagogical decisions ---
    if inp.fold_status == "model_not_trained":
        return AdaptiveOutput(
            action="continue",
            playback_speed=1.0,
            message=(
                "Fold recognition isn't available yet in this environment "
                "(model not trained). Use manual Next/Repeat controls for now."
            ),
        )

    if inp.hand_alignment == "not_detected":
        return AdaptiveOutput(
            action="supportive_message",
            playback_speed=1.0,
            message="I can't see your hands clearly. Please bring them into the highlighted area.",
        )

    if inp.fold_status == "low_confidence":
        return AdaptiveOutput(
            action="supportive_message",
            playback_speed=1.0,
            message="Please position the paper clearly and try again.",
        )

    # --- CASE 4/5: possible frustration or fatigue signal, regardless of fold correctness.
    # This must be checked BEFORE the "correct fold -> continue" case below, otherwise a
    # correct fold with good hand alignment always short-circuits to continue and the
    # engine never gets a chance to notice frustration on an otherwise-successful step. ---
    if inp.engagement_state == "possible_frustration":
        speed = _speed_for_mistakes(max(inp.consecutive_incorrect_attempts, 1))
        return AdaptiveOutput(
            action="slow_down",
            playback_speed=speed,
            message="Let's try this step slowly, one fold at a time.",
            encouragement="You're doing fine -- there's no time limit here.",
        )

    # --- CASE 1: correct fold, hands aligned ---
    if is_correct_fold and inp.hand_alignment == "good":
        encouragement = None
        if inp.engagement_state == "possible_low_engagement":
            encouragement = "Nice work -- take a breath before the next fold if you'd like."
        return AdaptiveOutput(
            action="continue",
            playback_speed=1.0,
            message="Great job! You folded this step correctly.",
            encouragement=encouragement,
        )

    # --- CASE 2 / 3: incorrect fold ---
    if not is_correct_fold:
        speed = _speed_for_mistakes(inp.consecutive_incorrect_attempts + 1)
        if inp.consecutive_incorrect_attempts + 1 >= 2:
            message = "Let's slow down and go through this fold together, step by step."
        else:
            message = "Not quite -- let's try this fold again."
        return AdaptiveOutput(
            action="repeat_step",
            playback_speed=speed,
            message=message,
        )

    # Fallback (should rarely be reached): safe default is to continue.
    return AdaptiveOutput(action="continue", playback_speed=1.0, message="Continue whenever you're ready.")