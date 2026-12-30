from pydantic import BaseModel
from typing import Optional


class StepCreateRequest(BaseModel):
    origami_id: str
    step_number: int
    title: str
    description: str
    video_path: Optional[str] = None
    image_path: Optional[str] = None
    audio_en: Optional[str] = None
    # Fields kept for future multilingual expansion (not implemented yet, English only for now):
    audio_kn: Optional[str] = None
    audio_hi: Optional[str] = None
    audio_te: Optional[str] = None
    audio_ta: Optional[str] = None


class StepUpdateRequest(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    video_path: Optional[str] = None
    image_path: Optional[str] = None
    audio_en: Optional[str] = None


class StepPublic(BaseModel):
    id: str
    origami_id: str
    step_number: int
    title: str
    description: str
    video_path: Optional[str] = None
    image_path: Optional[str] = None
    audio_en: Optional[str] = None
