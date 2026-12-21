import secrets
from datetime import datetime, timedelta, timezone
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import User, UserSession
from app.schemas.auth import LoginRequest, LoginResponse, RegisterRequest
from app.security import hash_password, hash_session_token
from app.services.errors import (
    EmailAlreadyRegisteredError,
    InvalidCredentialsError,
    InvalidSessionError,
)


def create_session(user_id: UUID, db: Session) -> tuple[str, UserSession]:
    """Dodaje sesję do transakcji, którą zatwierdza wywołujący.

    Zwraca jawny token do LoginResponse oraz UserSession z tokenem zapisanym w postaci skrótu.
    """
    token = secrets.token_urlsafe(32)
    session = UserSession(
        user_id=user_id,
        token_hash=hash_session_token(token),
        expires_at=datetime.now(timezone.utc) + timedelta(days=30),
    )
    db.add(session)
    return token, session


def register(payload: RegisterRequest, db: Session) -> LoginResponse:
    if db.scalar(select(User).where(User.email == payload.email)):
        raise EmailAlreadyRegisteredError("Podany adres e-mail jest już zarejestrowany.")
    user = User(
        email=payload.email,
        password_hash=hash_password(payload.password),
        display_name=payload.display_name,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    token, _ = create_session(user.id, db)
    db.commit()
    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user_id=user.id,
        display_name=user.display_name,
        email=user.email,
    )


def login(payload: LoginRequest, db: Session) -> LoginResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or user.password_hash != hash_password(payload.password):
        raise InvalidCredentialsError("Nieprawidłowy adres e-mail lub hasło.")

    token, _ = create_session(user.id, db)
    db.commit()
    return LoginResponse(
        access_token=token,
        token_type="bearer",
        user_id=user.id,
        display_name=user.display_name,
        email=user.email,
    )


def user_for_token(token: str, db: Session) -> User:
    session = db.scalar(
        select(UserSession).where(
            UserSession.token_hash == hash_session_token(token),
            UserSession.expires_at > datetime.now(timezone.utc),
        )
    )
    if session is None:
        raise InvalidSessionError("Sesja jest nieprawidłowa lub wygasła.")
    return session.user
