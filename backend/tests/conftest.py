import os
import sys
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import create_engine
from sqlalchemy.engine import make_url
from sqlalchemy.schema import CreateSchema, DropSchema

# Dodajemy katalog backendu do ścieżki importów przy uruchomieniu pytest z katalogu głównego.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

# Import aplikacji potrzebuje adresu, ale testy otwierają wyłącznie osobne połączenie testowe.
os.environ.setdefault("PUZZLEQUIZ_DATABASE_URL", "postgresql+psycopg://localhost/puzzlequiz_unused")

from app.config import settings


@pytest.fixture
def migration_config():
    backend_dir = Path(__file__).resolve().parents[1]
    config = Config(str(backend_dir / "alembic.ini"))
    config.set_main_option("script_location", str(backend_dir / "migrations"))
    return config


@pytest.fixture
def postgres_schema(monkeypatch):
    database_url = os.environ.get("PUZZLEQUIZ_TEST_DATABASE_URL")
    if not database_url:
        pytest.skip("Set PUZZLEQUIZ_TEST_DATABASE_URL to run the PostgreSQL tests")
    url = make_url(database_url)
    if url.drivername != "postgresql+psycopg" or not (url.database or "").endswith("_test"):
        pytest.fail("Use a postgresql+psycopg test database whose name ends with _test")

    schema = f"puzzlequiz_{uuid4().hex}"
    admin_engine = create_engine(url)
    try:
        with admin_engine.begin() as connection:
            connection.execute(CreateSchema(schema))
        try:
            # Każde połączenie testu i Alembic widzi tylko schemat utworzony dla tego testu.
            test_url = url.update_query_dict({"options": f"-csearch_path={schema}"})
            engine = create_engine(test_url)
            monkeypatch.setattr(settings, "database_url", test_url.render_as_string(hide_password=False))
            try:
                yield engine
            finally:
                engine.dispose()
        finally:
            with admin_engine.begin() as connection:
                connection.execute(DropSchema(schema, cascade=True))
    finally:
        admin_engine.dispose()


@pytest.fixture
def database(postgres_schema, migration_config):
    command.upgrade(migration_config, "head")
    return postgres_schema
