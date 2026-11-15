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
uvicorn app.main:app --reload
```

Set `PUZZLEQUIZ_DATABASE_URL` in `backend/.env` to a PostgreSQL connection
string before running migrations. Copy `backend/.env.example` as a starting
point and replace its placeholders. The `.env` file is ignored by git.
Production authentication, secret management, migrations at deploy time, and
HTTPS are intentionally out of scope for this scaffold.

The API is versioned under `/api/v1`. Login issues a random session token;
its hash and expiration are stored in the database. Protected endpoints use
`Authorization: Bearer`. Password hashing remains development-only.

## Code organization

- `app/models/`: SQLAlchemy tables and relationships, with one `Base` in `base.py`.
- `app/schemas/`: Pydantic request and response validation.
- `app/routes/`: HTTP endpoints and translation of expected operation errors.
- `app/services/`: account, profile and progress operations and their transaction boundaries.
- `app/dependencies/auth.py`: authenticated-user dependency.
- `app/security.py`: password and token hashing helpers.
- `app/database.py`: engine, sessions, `get_db` and local table initialization.
- `app/config.py`: environment configuration.
- `app/main.py`: application creation and router registration.

Services do not depend on FastAPI. Schemas do not query the database.
`app/models/__init__.py` registers all models for application initialization and Alembic.
Future features add files to these areas when implemented; no placeholder modules are required.

## Verification

From the repository root, using the Python environment with backend dependencies:

```powershell
python -m pytest backend/tests -q
```

The existing checks cover endpoint paths, account isolation, session validation,
maximum scores and migrations on a temporary SQLite database. HTTP checks may be
skipped if the environment cannot create the socket pair required by asyncio.
These checks do not verify the user's PostgreSQL instance or the mobile UI.
