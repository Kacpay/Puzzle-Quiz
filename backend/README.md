# PuzzleQuiz backend

This directory contains the account and progress API scaffold for the MVP. The
backend deliberately does **not** contain quiz questions, categories, boards,
images, or other local game content. Those assets remain in the mobile client.

## Run locally

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Copy `backend/.env.example` to `backend/.env` and set the required
`PUZZLEQUIZ_DATABASE_URL` to an existing PostgreSQL database. The `.env`
file is ignored by git. Alembic creates and updates the database schema.
Run the migrations in `backend` before the first start and after upgrades
that include schema changes:

```powershell
python -m alembic upgrade head
python -m uvicorn app.main:app --reload
```

Production authentication, secret management, migrations at deploy time, and
HTTPS are intentionally out of scope for this scaffold.

The API is versioned under `/api/v1`. Login issues a random session token;
its hash and expiration are stored in the database. Login and registration
also return the account's display name and email. Protected endpoints use
`Authorization: Bearer`. Password hashing remains development-only.

## Code organization

- `app/models/`: SQLAlchemy tables and relationships, with one `Base` in `base.py`.
- `app/schemas/`: Pydantic request and response validation.
- `app/routes/`: HTTP endpoints and translation of expected operation errors.
- `app/services/`: account and progress operations and their transaction boundaries.
- `app/dependencies/auth.py`: authenticated-user dependency.
- `app/security.py`: password and token hashing helpers.
- `app/database.py`: PostgreSQL engine, sessions and `get_db`.
- `app/config.py`: environment configuration.
- `app/main.py`: application creation and router registration.

Services do not depend on FastAPI. Schemas do not query the database.
`app/models/__init__.py` registers all models for Alembic.
Future features add files to these areas when implemented; no placeholder modules are required.

## Verification

Create a separate PostgreSQL database such as `puzzlequiz_test` and give the
test user permission to create schemas in it. Set `PUZZLEQUIZ_TEST_DATABASE_URL`
to its address using the `postgresql+psycopg` driver. The database name must end
in `_test`. Each database test applies migrations in its own temporary schema.
From the repository root, using the Python environment with backend dependencies:

```powershell
python -m pytest backend/tests -q
```

Without `PUZZLEQUIZ_TEST_DATABASE_URL`, pytest runs the endpoint and model check
and skips database tests. With it, tests cover account isolation, session
validation, maximum scores and migrations. HTTP checks may be skipped if the
environment cannot create the socket pair required by asyncio.
