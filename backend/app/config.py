from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import make_url
from sqlalchemy.exc import ArgumentError


class Settings(BaseSettings):
    database_url: str
    model_config = SettingsConfigDict(
        env_file=".env", env_prefix="PUZZLEQUIZ_", hide_input_in_errors=True,
    )

    @field_validator("database_url")
    @classmethod
    def require_postgresql(cls, value: str) -> str:
        try:
            is_postgresql = make_url(value).get_backend_name() == "postgresql"
        except ArgumentError:
            is_postgresql = False
        if not is_postgresql:
            raise ValueError("PUZZLEQUIZ_DATABASE_URL musi być adresem połączenia z PostgreSQL.")
        return value


settings = Settings()

