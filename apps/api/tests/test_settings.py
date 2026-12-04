"""Tests of the settings of the API, read from the environment and the `.env` file."""

from pathlib import Path

import pytest
from pydantic import ValidationError

from fanal.settings import Settings

VARIABLES = (
    "DATABASE_URL",
    "SENTRY_DSN",
    "SENTRY_ENVIRONMENT",
    "CORS_ORIGINS",
    "WEB_APP_URL",
    "MEDIA_FOLDER",
)
"""Environment variables that the settings read."""

DSN = "https://public-key@o1.ingest.sentry.io/1"
"""A DSN in the format of Sentry, which points to no real project."""

DATABASE_URL = "postgresql+psycopg://fanal:fanal@localhost:5432/fanal"
"""URL of the local database of docker compose."""


@pytest.fixture(autouse=True)
def clear_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    for variable in VARIABLES:
        monkeypatch.delenv(variable, raising=False)


def test_defaults_without_any_variable() -> None:
    settings = Settings(_env_file=None)

    assert settings.database_url is None
    assert settings.sentry_dsn is None
    assert settings.sentry_environment == "development"
    assert settings.cors_origins == []
    assert settings.web_app_url == "http://localhost:5173"
    assert settings.media_folder == Path("uploads")


def test_reads_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", DATABASE_URL)
    monkeypatch.setenv("SENTRY_DSN", DSN)
    monkeypatch.setenv("SENTRY_ENVIRONMENT", "production")
    monkeypatch.setenv("CORS_ORIGINS", "https://fanal.issoufi.fr")
    monkeypatch.setenv("WEB_APP_URL", "https://fanal.issoufi.fr")
    monkeypatch.setenv("MEDIA_FOLDER", "/var/lib/fanal/media")

    settings = Settings(_env_file=None)

    assert settings.database_url == DATABASE_URL
    assert settings.sentry_dsn == DSN
    assert settings.sentry_environment == "production"
    assert settings.cors_origins == ["https://fanal.issoufi.fr"]
    assert settings.web_app_url == "https://fanal.issoufi.fr"
    assert settings.media_folder == Path("/var/lib/fanal/media")


@pytest.mark.parametrize("value", ["https://fanal.issoufi.fr/", " https://fanal.issoufi.fr// "])
def test_drops_the_trailing_slash_of_the_web_app(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("WEB_APP_URL", value)

    assert Settings(_env_file=None).web_app_url == "https://fanal.issoufi.fr"


@pytest.mark.parametrize("value", ["", "   "])
def test_refuses_a_blank_web_app(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("WEB_APP_URL", value)

    with pytest.raises(ValidationError):
        Settings(_env_file=None)


@pytest.mark.parametrize("value", ["", "   ", "\t\n"])
def test_reads_a_blank_dsn_as_no_dsn(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("SENTRY_DSN", value)

    assert Settings(_env_file=None).sentry_dsn is None


@pytest.mark.parametrize("value", ["", "   ", "\t\n"])
def test_reads_a_blank_database_url_as_none(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("DATABASE_URL", value)

    assert Settings(_env_file=None).database_url is None


@pytest.mark.parametrize(
    ("value", "origins"),
    [
        ("http://localhost:5173", ["http://localhost:5173"]),
        (
            " http://localhost:5173 , https://fanal.issoufi.fr/ ",
            ["http://localhost:5173", "https://fanal.issoufi.fr"],
        ),
        ("http://localhost:5173,,", ["http://localhost:5173"]),
        ("", []),
        (" , ", []),
    ],
)
def test_splits_the_origins_on_commas(
    monkeypatch: pytest.MonkeyPatch, value: str, origins: list[str]
) -> None:
    monkeypatch.setenv("CORS_ORIGINS", value)

    assert Settings(_env_file=None).cors_origins == origins


def test_keeps_origins_given_as_a_list() -> None:
    settings = Settings(_env_file=None, cors_origins=["https://fanal.issoufi.fr"])

    assert settings.cors_origins == ["https://fanal.issoufi.fr"]


def test_reads_the_env_file_under_the_environment(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "SENTRY_ENVIRONMENT=preview\nCORS_ORIGINS=http://localhost:5173\nRESEND_API_KEY=x\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("SENTRY_ENVIRONMENT", "production")

    settings = Settings(_env_file=env_file)

    assert settings.sentry_environment == "production"
    assert settings.cors_origins == ["http://localhost:5173"]
