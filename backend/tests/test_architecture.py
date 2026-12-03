import asyncio
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

import httpx
import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.config import Config
from alembic.migration import MigrationContext
from sqlalchemy import create_engine, inspect, select
from sqlalchemy.orm import Session

from app.schemas.auth import LoginRequest, RegisterRequest
from app.dependencies.auth import current_user
from app.routes.auth import login, register
from app.config import settings
from app.models.base import Base
from app.database import get_db
from app.main import app
from app.models import UserSession
from app.routes.profile import read_profile
from app.schemas.progress import CompletedBoardCreate, PointsEntryCreate
from app.routes.progress import add_points, complete_board, read_progress


@pytest.fixture
def database(tmp_path):
    engine = create_engine(f"sqlite:///{(tmp_path / 'test.db').as_posix()}", connect_args={"check_same_thread": False})
    Base.metadata.create_all(engine)
    try:
        yield engine
    finally:
        engine.dispose()


def test_account_session_and_progress_http(database):
    # Pętla asyncio na Windows tworzy lokalną parę gniazd, co w ograniczonym środowisku może zawiesić test.
    try:
        probe = subprocess.run(
            [sys.executable, '-c', 'import socket; a,b=socket.socketpair(); a.close(); b.close()'],
            capture_output=True, timeout=5,
        )
    except subprocess.TimeoutExpired:
        pytest.skip('Environment blocks the local socket pair required by Windows asyncio')
    if probe.returncode:
        pytest.skip('Local socket pair unavailable for asyncio HTTP tests')
    def test_db():
        with Session(database, expire_on_commit=False) as db:
            yield db

    app.dependency_overrides[get_db] = test_db

    async def scenario():
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="http://test") as client:
            async def request(method, path, **kwargs):
                return await asyncio.wait_for(client.request(method, '/api/v1' + path, **kwargs), timeout=5)

            registered = await request('POST', '/auth/register', json={
                'email': 'player@example.com', 'password': 'password', 'display_name': 'Player',
            })
            assert registered.status_code == 201
            auth = registered.json()
            assert set(auth) == {'access_token', 'token_type', 'user_id'}
            duplicate = await request('POST', '/auth/register', json={
                'email': 'player@example.com', 'password': 'password', 'display_name': 'Player',
            })
            assert duplicate.status_code == 409
            assert duplicate.json() == {'detail': 'Email is already registered'}
            rejected = await request('POST', '/auth/login', json={
                'email': 'player@example.com', 'password': 'wrong-password',
            })
            assert rejected.status_code == 401
            assert rejected.json() == {'detail': 'Invalid email or password'}
            headers = {'Authorization': 'Bearer ' + auth['access_token']}
            assert (await request('GET', '/profile')).status_code == 401
            assert (await request('GET', '/profile', headers={'X-User-ID': auth['user_id']})).status_code == 401
            assert (await request('GET', '/profile', headers={'Authorization': 'Bearer invalid'})).status_code == 401
            profile = await request('GET', '/profile', headers=headers)
            assert profile.status_code == 200
            assert profile.json()['email'] == 'player@example.com'
            assert 'password_hash' not in profile.json()
            payload = {'board_id': 'solar-system'}
            first = await request('POST', '/progress/completed-boards', json=payload, headers=headers)
            again = await request('POST', '/progress/completed-boards', json=payload, headers=headers)
            assert first.status_code == again.status_code == 201
            assert first.json()['id'] == again.json()['id']
            assert (await request('POST', '/progress/points', json={**payload, 'points': 100}, headers=headers)).status_code == 201
            progress = (await request('GET', '/progress', headers=headers)).json()
            assert len(progress['completed_boards']) == len(progress['points']) == 1
            other = (await request('POST', '/auth/register', json={
                'email': 'other@example.com', 'password': 'password', 'display_name': 'Other',
            })).json()
            other_headers = {'Authorization': 'Bearer ' + other['access_token']}
            assert (await request('GET', '/progress', headers=other_headers)).json() == {'completed_boards': [], 'points': []}
            logged_in = await request('POST', '/auth/login', json={'email': 'player@example.com', 'password': 'password'})
            assert logged_in.status_code == 200
            with Session(database) as db:
                for session in db.scalars(select(UserSession)):
                    session.expires_at = datetime.now(timezone.utc) - timedelta(days=1)
                db.commit()
            assert (await request('GET', '/profile', headers=headers)).status_code == 401
            assert (await request('GET', '/progress', headers=headers)).status_code == 401

    try:
        asyncio.run(scenario())
    finally:
        app.dependency_overrides.clear()


def test_modular_backend_keeps_endpoint_paths():
    paths = app.openapi()['paths']
    assert set(paths) == {
        '/api/v1/auth/register', '/api/v1/auth/login', '/api/v1/profile',
        '/api/v1/progress', '/api/v1/progress/completed-boards', '/api/v1/progress/points',
        '/api/v1/progress/game-attempts',
    }
    assert set(Base.metadata.tables) == {'users', 'user_sessions', 'completed_boards', 'points_entries', 'game_attempts'}


@pytest.mark.parametrize('existing', [False, True])
def test_alembic_upgrade_preserves_data_and_matches_models(tmp_path, monkeypatch, existing):
    url = f"sqlite:///{(tmp_path / 'migrations.db').as_posix()}"
    monkeypatch.setattr(settings, 'database_url', url)
    config = Config()
    config.set_main_option('script_location', str(Path(__file__).resolve().parents[1] / 'migrations'))
    if existing:
        command.upgrade(config, '0001_initial')
        engine = create_engine(url)
        with engine.begin() as connection:
            connection.exec_driver_sql("INSERT INTO users VALUES ('00000000000000000000000000000001', 'existing@example.com', 'hash', 'Existing', '2026-01-01 00:00:00')")
        command.upgrade(config, '0002_user_sessions')
        with engine.begin() as connection:
            for index, score in enumerate([500, 700, 600], 1):
                connection.exec_driver_sql(
                    "INSERT INTO points_entries VALUES (?, ?, ?, ?, ?)",
                    (f'{index:032x}', '00000000000000000000000000000001', 'board', score, '2026-01-01 00:00:00'),
                )
        engine.dispose()
    command.upgrade(config, 'head')
    engine = create_engine(url)
    try:
        assert set(inspect(engine).get_table_names()) == {'alembic_version', 'users', 'user_sessions', 'completed_boards', 'points_entries', 'game_attempts'}
        with engine.connect() as connection:
            assert connection.exec_driver_sql('SELECT version_num FROM alembic_version').scalar() == '0004_game_attempts'
            assert compare_metadata(MigrationContext.configure(connection), Base.metadata) == []
            assert connection.exec_driver_sql('SELECT COUNT(*) FROM game_attempts').scalar() == 0
            if existing:
                assert connection.exec_driver_sql('SELECT email FROM users').scalar() == 'existing@example.com'
                assert connection.exec_driver_sql('SELECT points FROM points_entries').all() == [(700,)]
    finally:
        engine.dispose()


def test_accounts_and_progress_with_real_database(database):
    with Session(database, expire_on_commit=False) as db:
        auth = register(RegisterRequest(email='a@example.com', password='password', display_name='A'), db)
        logged = login(LoginRequest(email='a@example.com', password='password'), db)
        user = current_user('Bearer ' + logged.access_token, db)
        assert user.id == auth.user_id
        payload = CompletedBoardCreate(board_id='solar-system')
        first = complete_board(payload, user, db)
        assert complete_board(payload, user, db).id == first.id
        add_points(PointsEntryCreate(board_id='solar-system', points=100), user, db)
        profile = read_profile(user, db)
        assert profile.completed_boards_count == 1
        assert profile.total_points == 100
        assert len(read_progress(user).completed_boards) == 1
        other_auth = register(RegisterRequest(email='b@example.com', password='password', display_name='B'), db)
        other = current_user('Bearer ' + other_auth.access_token, db)
        assert read_progress(other).completed_boards == []
        assert read_progress(other).points == []
        from fastapi import HTTPException
        for token in [None, 'Bearer invalid']:
            with pytest.raises(HTTPException) as error:
                current_user(token, db)
            assert error.value.status_code == 401
        for session in db.scalars(select(UserSession)):
            session.expires_at = datetime.now(timezone.utc) - timedelta(days=1)
        db.commit()
        with pytest.raises(HTTPException) as error:
            current_user('Bearer ' + logged.access_token, db)
        assert error.value.status_code == 401


def test_points_retries_and_best_score(database):
    from app.models import PointsEntry
    with Session(database, expire_on_commit=False) as db:
        auth = register(RegisterRequest(email='best@example.com', password='password', display_name='Best'), db)
        user = current_user('Bearer ' + auth.access_token, db)
        from fastapi import HTTPException
        with pytest.raises(HTTPException) as error:
            add_points(PointsEntryCreate(board_id='board', points=100), user, db)
        assert error.value.status_code == 409
        complete_board(CompletedBoardCreate(board_id='board'), user, db)
        ids = [add_points(PointsEntryCreate(board_id='board', points=score), user, db).id for score in [500, 700, 600, 700]]
        assert len(set(ids)) == 1
        assert list(db.scalars(select(PointsEntry.points))) == [700]
        assert read_profile(user, db).total_points == 700


def test_concurrent_uploads_keep_one_completion_and_maximum(database):
    from concurrent.futures import ThreadPoolExecutor
    from threading import Barrier
    from app.models import User, PointsEntry, CompletedBoard
    with Session(database, expire_on_commit=False) as db:
        auth = register(RegisterRequest(email='concurrent@example.com', password='password', display_name='Concurrent'), db)
        user_id = auth.user_id
    barrier = Barrier(4)
    def upload(score):
        with Session(database, expire_on_commit=False) as db:
            user = db.get(User, user_id)
            barrier.wait(timeout=10)
            complete_board(CompletedBoardCreate(board_id='board'), user, db)
            return add_points(PointsEntryCreate(board_id='board', points=score), user, db).id
    with ThreadPoolExecutor(max_workers=4) as workers:
        ids = list(workers.map(upload, [500, 700, 600, 700]))
    assert len(set(ids)) == 1
    with Session(database) as db:
        assert len(list(db.scalars(select(CompletedBoard)))) == 1
        assert list(db.scalars(select(PointsEntry.points))) == [700]
