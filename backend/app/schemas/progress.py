from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field


class CompletedBoardCreate(BaseModel):
    board_id: str = Field(min_length=1, max_length=100)


class CompletedBoardResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    board_id: str
    completed_at: datetime


class PointsEntryCreate(BaseModel):
    board_id: str = Field(min_length=1, max_length=100)
    points: int


class PointsEntryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    board_id: str
    points: int
    earned_at: datetime


class ProgressResponse(BaseModel):
    completed_boards: list[CompletedBoardResponse]
    points: list[PointsEntryResponse]
