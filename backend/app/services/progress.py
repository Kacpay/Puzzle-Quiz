from datetime import datetime, timezone
from uuid import uuid4

from sqlalchemy import select
from sqlalchemy.orm import Session
from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from app.models import CompletedBoard, PointsEntry, User
from app.schemas.progress import (
    CompletedBoardCreate,
    CompletedBoardResponse,
    PointsEntryCreate,
    PointsEntryResponse,
    ProgressResponse,
)
from app.services.errors import BoardNotCompletedError


def read_progress(user: User) -> ProgressResponse:
    return ProgressResponse(
        completed_boards=[CompletedBoardResponse.model_validate(item) for item in user.completed_boards],
        points=[PointsEntryResponse.model_validate(item) for item in user.points_entries],
    )


def complete_board(
    payload: CompletedBoardCreate,
    user: User,
    db: Session,
) -> CompletedBoard:
    """Zatwierdza ukończenie planszy i przy ponowieniu zwraca istniejący rekord."""
    insert = pg_insert if db.get_bind().dialect.name == "postgresql" else sqlite_insert
    db.execute(insert(CompletedBoard).values(
        id=uuid4(), user_id=user.id, board_id=payload.board_id, completed_at=datetime.now(timezone.utc),
    ).on_conflict_do_nothing(index_elements=["user_id", "board_id"]))
    db.commit()
    return db.scalar(select(CompletedBoard).where(
        CompletedBoard.user_id == user.id, CompletedBoard.board_id == payload.board_id,
    ).execution_options(populate_existing=True))


def add_points(
    payload: PointsEntryCreate,
    user: User,
    db: Session,
) -> PointsEntry:
    """Zatwierdza najlepszy wynik dla ukończonej planszy i zwraca zapisany rekord.

    Zgłasza BoardNotCompletedError, jeśli ukończenie nie zostało jeszcze zapisane.
    """
    if db.scalar(select(CompletedBoard.id).where(
        CompletedBoard.user_id == user.id, CompletedBoard.board_id == payload.board_id,
    )) is None:
        raise BoardNotCompletedError("Complete the board before saving points")
    insert = pg_insert if db.get_bind().dialect.name == "postgresql" else sqlite_insert
    statement = insert(PointsEntry).values(
        id=uuid4(), user_id=user.id, board_id=payload.board_id, points=payload.points,
        earned_at=datetime.now(timezone.utc),
    )
    # PostgreSQL lub SQLite rozstrzyga konflikt przy zapisie, żeby ponowienie nie obniżyło wyniku.
    db.execute(statement.on_conflict_do_update(
        index_elements=["user_id", "board_id"],
        set_={"points": statement.excluded.points, "earned_at": statement.excluded.earned_at},
        where=statement.excluded.points > PointsEntry.points,
    ))
    db.commit()
    return db.scalar(select(PointsEntry).where(
        PointsEntry.user_id == user.id, PointsEntry.board_id == payload.board_id,
    ).execution_options(populate_existing=True))
