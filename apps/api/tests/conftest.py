"""Shared pytest fixtures."""

import os

# The tests never send an error to Sentry, whatever the .env file of the developer holds: the
# environment wins over that file, and `fanal.main` reads it as soon as it is imported.
os.environ["SENTRY_DSN"] = ""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from fanal.main import create_app
from fanal.settings import Settings


@pytest.fixture
def settings() -> Settings:
    """Settings of a test: the defaults, without the environment nor the `.env` file."""
    return Settings(
        _env_file=None,
        database_url=None,
        sentry_dsn=None,
        sentry_environment="test",
        cors_origins=[],
    )


@pytest.fixture
def client(settings: Settings) -> Iterator[TestClient]:
    """HTTP client bound to a fresh instance of the application."""
    with TestClient(create_app(settings)) as test_client:
        yield test_client
