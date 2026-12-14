"""Sprawdza stan PostgreSQL i usuwa konta utworzone przez test integracyjny klienta."""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from sqlalchemy import create_engine, inspect, select, text
from sqlalchemy.orm import Session

from app.config import settings
from app.models import CompletedBoard, PointsEntry, User


def main():
    action = sys.argv[1]
    emails = json.load(sys.stdin)
    if not isinstance(emails, list) or not all(
        isinstance(email, str) and re.fullmatch(r"progress-sync-[a-f0-9]{32}-[ab]@example\.com", email)
        for email in emails
    ):
        raise ValueError("Invalid integration account identifiers")
    engine = create_engine(settings.database_url, connect_args={"connect_timeout": 5})
    try:
        assert engine.dialect.name == "postgresql", "PostgreSQL is required"
        if action == "preflight":
            with engine.connect() as connection:
                assert connection.execute(text("SELECT version_num FROM alembic_version")).scalar_one() == "0004_game_attempts"
                indexes = inspect(connection).get_indexes("points_entries")
                assert any(index["name"] == "uq_points_entries_user_board" and index["unique"]
                           and index["column_names"] == ["user_id", "board_id"] for index in indexes)
                assert inspect(connection).get_pk_constraint("game_attempts")["constrained_columns"] == ["user_id", "id"]
            print(json.dumps({"database": "postgresql", "revision": "0004_game_attempts", "unique_index": True}))
        elif action in {"inspect", "cleanup"}:
            with Session(engine) as db:
                result = []
                for email in emails:
                    user = db.scalar(select(User).where(User.email == email))
                    if user is None:
                        result.append(None)
                        continue
                    boards = list(db.scalars(select(CompletedBoard.board_id).where(CompletedBoard.user_id == user.id)))
                    scores = list(db.scalars(select(PointsEntry.points).where(PointsEntry.user_id == user.id)))
                    result.append({"boards": boards, "scores": scores})
                    if action == "cleanup":
                        db.delete(user)
                if action == "cleanup":
                    db.commit()
                    assert not list(db.scalars(select(User).where(User.email.in_(emails))))
                print(json.dumps(result))
        else:
            raise ValueError("Unknown action")
    finally:
        engine.dispose()


if __name__ == "__main__":
    try:
        main()
    except Exception as error:
        # Komunikaty wyjątków bazy mogą zawierać adres połączenia lub dane logowania.
        print(f"PostgreSQL verification failed: {type(error).__name__}", file=sys.stderr)
        sys.exit(1)
