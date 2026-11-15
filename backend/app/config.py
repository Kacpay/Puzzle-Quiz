from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    database_url: str = "sqlite:///./puzzlequiz.db"
    model_config = SettingsConfigDict(env_file=".env", env_prefix="PUZZLEQUIZ_")


settings = Settings()

