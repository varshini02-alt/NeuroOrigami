from pydantic import BaseModel, Field
from typing import Optional, Literal

Difficulty = Literal["easy", "medium", "hard"]


class OrigamiCreateRequest(BaseModel):
    name: str
    difficulty: Difficulty
    description: str
    number_of_steps: int = Field(..., ge=1)
    estimated_minutes: int = Field(default=10, ge=1)
    status: Literal["draft", "published"] = "draft"


class OrigamiUpdateRequest(BaseModel):
    name: Optional[str] = None
    difficulty: Optional[Difficulty] = None
    description: Optional[str] = None
    number_of_steps: Optional[int] = None
    estimated_minutes: Optional[int] = None
    status: Optional[Literal["draft", "published"]] = None
    image_path: Optional[str] = None


class OrigamiPublic(BaseModel):
    id: str
    name: str
    difficulty: Difficulty
    description: str
    number_of_steps: int
    estimated_minutes: int
    image_path: Optional[str] = None
    status: str
