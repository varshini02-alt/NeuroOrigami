from pydantic import BaseModel
from typing import Optional, Literal


class SessionCreateRequest(BaseModel):
    origami_id: str


class StepResultSubmit(BaseModel):
    step_number: int
    expected_step: int
    detected_step: Optional[int] = None
    confidence: Optional[float] = None
    hand_alignment: Optional[Literal["good", "poor", "not_detected"]] = None
    emotion: Optional[str] = None
    engagement_status: Optional[str] = None
    result: Literal["correct", "incorrect", "low_confidence"]
    mistake_type: Optional[str] = None
    time_taken_seconds: Optional[float] = None


class SessionCompleteRequest(BaseModel):
    session_id: str


class AdaptiveFeedbackResponse(BaseModel):
    action: Literal["continue", "repeat_step", "slow_down", "supportive_message"]
    playback_speed: float
    message: str
    encouragement: Optional[str] = None
