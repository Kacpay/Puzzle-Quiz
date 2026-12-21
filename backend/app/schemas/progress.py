from datetime import datetime
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, ConfigDict, Field, model_validator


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


class GameAttemptResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    board_id: str = Field(min_length=1, max_length=100)
    finished_at: datetime
    correct_answers: int = Field(ge=0, le=2147483647, strict=True)
    errors: int = Field(ge=0, le=2147483647, strict=True)
    quiz_revealed_pieces: int = Field(ge=0, le=2147483647, strict=True)
    total_pieces: int = Field(gt=0, le=2147483647, strict=True)
    max_errors: int = Field(gt=0, le=2147483647, strict=True)


class GameAttemptCreate(GameAttemptResponse):
    finished_at: AwareDatetime

    @model_validator(mode="after")
    def validate_success(self):
        if self.errors >= self.max_errors:
            raise ValueError("Rozgrywka zakończona sukcesem musi mieć pozostałe próby.")
        if not self.correct_answers <= self.quiz_revealed_pieces <= self.total_pieces:
            raise ValueError("Nieprawidłowa liczba pól odsłoniętych przez quiz.")
        if (self.correct_answers == 0) != (self.quiz_revealed_pieces == 0):
            raise ValueError("Liczba poprawnych odpowiedzi musi być zgodna z liczbą odsłoniętych pól.")
        return self


class ProgressResponse(BaseModel):
    completed_boards: list[CompletedBoardResponse]
    points: list[PointsEntryResponse]
    game_attempts: list[GameAttemptResponse] = Field(default_factory=list)
