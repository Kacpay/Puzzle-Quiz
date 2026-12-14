from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import current_user
from app.models import CompletedBoard, GameAttempt, PointsEntry, User
from app.schemas.progress import (
    CompletedBoardCreate,
    CompletedBoardResponse,
    GameAttemptCreate,
    GameAttemptResponse,
    PointsEntryCreate,
    PointsEntryResponse,
    ProgressResponse,
)
from app.services import progress
from app.services.errors import BoardNotCompletedError

router = APIRouter()


@router.get("", response_model=ProgressResponse, response_model_exclude_defaults=True)
def read_progress(user: User = Depends(current_user)) -> ProgressResponse:
    return progress.read_progress(user)


@router.post("/completed-boards", response_model=CompletedBoardResponse, status_code=status.HTTP_201_CREATED)
def complete_board(
    payload: CompletedBoardCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> CompletedBoard:
    return progress.complete_board(payload, user, db)


@router.post("/points", response_model=PointsEntryResponse, status_code=status.HTTP_201_CREATED)
def add_points(
    payload: PointsEntryCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> PointsEntry:
    try:
        return progress.add_points(payload, user, db)
    except BoardNotCompletedError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error


@router.post("/game-attempts", response_model=GameAttemptResponse, status_code=status.HTTP_201_CREATED)
def record_game_attempt(
    payload: GameAttemptCreate,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
) -> GameAttempt:
    try:
        return progress.record_game_attempt(payload, user, db)
    except BoardNotCompletedError as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
