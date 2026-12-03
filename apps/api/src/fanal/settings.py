"""Settings of the API, read from the environment and from the `.env` file of `apps/api`.

Each field reads the environment variable of the same name in capitals, such as `SENTRY_DSN`.
`.env.example` lists them with local values.
"""

from typing import Annotated

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

DEFAULT_ENVIRONMENT = "development"
"""Environment of the API when `SENTRY_ENVIRONMENT` is not set: a developer's machine."""

ORIGIN_SEPARATOR = ","
"""Separator of the origins in `CORS_ORIGINS`."""


class Settings(BaseSettings):
    """Settings of the API. A missing variable takes its default: the API starts without any."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str | None = Field(
        default=None,
        description=(
            "Postgres of the API, as an SQLAlchemy URL with the psycopg driver, such as "
            "`postgresql+psycopg://user:password@host:5432/fanal`. Needed by the migrations."
        ),
    )
    sentry_dsn: str | None = Field(
        default=None,
        description="DSN of the Sentry project of the API. Without it, no error is sent.",
    )
    sentry_environment: str = Field(
        default=DEFAULT_ENVIRONMENT,
        description="Environment that Sentry files the errors under, such as `production`.",
    )
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=list,
        description=(
            "Origins of the web app allowed to call the API from a browser, separated by commas, "
            "such as `http://localhost:5173`. None by default."
        ),
    )

    @field_validator("database_url", "sentry_dsn", mode="before")
    @classmethod
    def drop_blank_values(cls, value: object) -> object:
        """Read a blank value, such as `SENTRY_DSN=` in `.env`, as none."""
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, value: object) -> object:
        """Split `CORS_ORIGINS` on commas, dropping the blanks and a trailing slash of each."""
        if not isinstance(value, str):
            return value
        origins = (origin.strip().rstrip("/") for origin in value.split(ORIGIN_SEPARATOR))
        return [origin for origin in origins if origin]
