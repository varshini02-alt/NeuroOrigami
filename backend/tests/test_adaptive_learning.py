"""
Unit tests for the adaptive learning engine. No database or web server needed --
this tests pure decision logic, per the module's design.
"""
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

from app.ai.adaptive_learning import decide, AdaptiveInput


def test_correct_fold_continues():
    result = decide(AdaptiveInput(
        current_step=3, expected_step=3, detected_step=3,
        fold_status="ok", fold_confidence=0.92, hand_alignment="good",
        engagement_state="normal_engagement",
        consecutive_incorrect_attempts=0, total_attempts_this_step=1,
    ))
    assert result.action == "continue"
    assert result.playback_speed == 1.0


def test_incorrect_fold_repeats_and_slows():
    result = decide(AdaptiveInput(
        current_step=3, expected_step=3, detected_step=2,
        fold_status="ok", fold_confidence=0.8, hand_alignment="good",
        engagement_state="normal_engagement",
        consecutive_incorrect_attempts=0, total_attempts_this_step=1,
    ))
    assert result.action == "repeat_step"
    assert result.playback_speed == 0.75


def test_repeated_incorrect_slows_further():
    result = decide(AdaptiveInput(
        current_step=3, expected_step=3, detected_step=2,
        fold_status="ok", fold_confidence=0.8, hand_alignment="good",
        engagement_state="normal_engagement",
        consecutive_incorrect_attempts=2, total_attempts_this_step=3,
    ))
    assert result.action == "repeat_step"
    assert result.playback_speed == 0.5


def test_frustration_triggers_slow_down_even_if_correct():
    result = decide(AdaptiveInput(
        current_step=3, expected_step=3, detected_step=3,
        fold_status="ok", fold_confidence=0.9, hand_alignment="good",
        engagement_state="possible_frustration",
        consecutive_incorrect_attempts=0, total_attempts_this_step=1,
    ))
    assert result.action == "slow_down"


def test_hands_not_detected_gives_supportive_message_not_a_mistake():
    result = decide(AdaptiveInput(
        current_step=1, expected_step=1, detected_step=None,
        fold_status="ok", fold_confidence=None, hand_alignment="not_detected",
        engagement_state=None,
        consecutive_incorrect_attempts=0, total_attempts_this_step=1,
    ))
    assert result.action == "supportive_message"


def test_untrained_model_does_not_block_progress():
    result = decide(AdaptiveInput(
        current_step=1, expected_step=1, detected_step=None,
        fold_status="model_not_trained", fold_confidence=None, hand_alignment="good",
        engagement_state=None,
        consecutive_incorrect_attempts=0, total_attempts_this_step=1,
    ))
    assert result.action == "continue"
    assert "not trained" in result.message.lower()
