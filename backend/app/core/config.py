"""Application settings, loaded from environment variables / a local .env file.

Secrets (database URL, JWT secret) have no hard-coded defaults on purpose:
the app refuses to start if they are missing.
"""

from functools import lru_cache
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "AFTERHOURS API"
    environment: Literal["development", "testing", "production"] = "development"
    debug: bool = False
    allow_demo_payments: bool = False

    database_url: str
    secret_key: str = Field(min_length=32)
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 60

    # Comma-separated string in .env, exposed as a list below.
    cors_origins: str = "http://localhost:5173"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
