from datetime import datetime
from uuid import UUID

from pydantic import BaseModel


class ProfileResponse(BaseModel):
    id: UUID
    email: str
    display_name: str
    created_at: datetime
    completed_boards_count: int
    total_points: int
