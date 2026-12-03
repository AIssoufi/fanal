"""Shared pytest fixtures: the settings, a client of the API, and the test databases.

The tests marked `database` run on the Postgres server of `DATABASE_URL`, without touching its
database: they create their own next to it, named after it with a `_test_` suffix, and drop them
at the end. Without `DATABASE_URL`, they are skipped on a developer's machine and fail in the CI,
which always provides one.
"""

import os

# The tests never send an error to Sentry, whatever the .env file of the developer holds: the
# environment wins over that file, and `fanal.main` reads it as soon as it is imported.
os.environ["SENTRY_DSN"] = ""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, make_url

from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, drop_database, recreate_database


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


@pytest.fixture(scope="session")
def database_url() -> str:
    """URL of the developer's or the CI's database, next to which the tests make their own."""
    url = Settings().database_url
    if url:
        return url
    if os.environ.get("CI"):
        pytest.fail("The CI runs the database tests: set DATABASE_URL.")
    pytest.skip("Set DATABASE_URL, or start the database with `docker compose up -d db`.")


@pytest.fixture(scope="session")
def server(database_url: str) -> Iterator[Engine]:
    """Engine on the database of `DATABASE_URL`, which creates and drops the test databases."""
    engine = create_engine(database_url, isolation_level="AUTOCOMMIT")
    yield engine
    engine.dispose()


@pytest.fixture(scope="session")
def make_database(server: Engine, database_url: str) -> Iterator[DatabaseFactory]:
    """Create empty test databases on demand, and drop them all at the end of the session."""
    made: list[str] = []
    base_name = make_url(database_url).database or "fanal"

    def make(suffix: str) -> str:
        name = f"{base_name}_test_{suffix}"
        recreate_database(server=server, name=name)
        made.append(name)
        return make_url(database_url).set(database=name).render_as_string(hide_password=False)

    yield make
    for name in made:
        drop_database(server=server, name=name)
