from datetime import datetime
from uuid import UUID, uuid4

from sqlalchemy import DateTime, ForeignKey, Index, Integer, String, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import Base


class CompletedBoard(Base):
    __tablename__ = "completed_boards"
    __table_args__ = (UniqueConstraint("user_id", "board_id"),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    board_id: Mapped[str] = mapped_column(String(100))
    completed_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    user = relationship("User", back_populates="completed_boards")


class PointsEntry(Base):
    __tablename__ = "points_entries"
    __table_args__ = (Index("uq_points_entries_user_board", "user_id", "board_id", unique=True),)

    id: Mapped[UUID] = mapped_column(primary_key=True, default=uuid4)
    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"))
    board_id: Mapped[str] = mapped_column(String(100))
    points: Mapped[int] = mapped_column(Integer)
    earned_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=datetime.utcnow)
    user = relationship("User", back_populates="points_entries")


class GameAttempt(Base):
    __tablename__ = "game_attempts"

    user_id: Mapped[UUID] = mapped_column(ForeignKey("users.id"), primary_key=True)
    id: Mapped[UUID] = mapped_column(primary_key=True)
    board_id: Mapped[str] = mapped_column(String(100))
    finished_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    correct_answers: Mapped[int] = mapped_column(Integer)
    errors: Mapped[int] = mapped_column(Integer)
    quiz_revealed_pieces: Mapped[int] = mapped_column(Integer)
    total_pieces: Mapped[int] = mapped_column(Integer)
    max_errors: Mapped[int] = mapped_column(Integer)
    user = relationship("User", back_populates="game_attempts")
