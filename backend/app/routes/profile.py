from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import current_user
from app.models import User
from app.schemas.profile import ProfileResponse
from app.services import profile

router = APIRouter()


@router.get("/profile", tags=["profile"], response_model=ProfileResponse)
def read_profile(user: User = Depends(current_user), db: Session = Depends(get_db)) -> ProfileResponse:
    return profile.read_profile(user)
