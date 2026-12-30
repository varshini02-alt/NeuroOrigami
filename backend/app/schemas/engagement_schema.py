from pydantic import BaseModel
from typing import Optional


class EngagementRecord(BaseModel):
    session_id: str
    timestamp: str
    emotion: str
    engagement_status: str
    note: Optional[str] = None
