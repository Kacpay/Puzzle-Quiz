from fastapi import FastAPI

from app.routes.auth import router as auth_router
from app.routes.profile import router as profile_router
from app.routes.progress import router as progress_router
from app.database import create_tables

app = FastAPI(title="PuzzleQuiz API", version="0.1.0")
app.include_router(auth_router, prefix="/api/v1")
app.include_router(profile_router, prefix="/api/v1")
app.include_router(progress_router, prefix="/api/v1/progress", tags=["progress"])


@app.on_event("startup")
def startup() -> None:
    # Lokalny start tworzy brakujące tabele. Przy wdrożeniu do zmian schematu służą migracje Alembic.
    create_tables()
