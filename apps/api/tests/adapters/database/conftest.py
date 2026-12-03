"""Databases of the integration tests, made on the Postgres server of `DATABASE_URL`.

The tests never touch the database of that URL: they create their own next to it, named after
it with a `_test_` suffix, and drop them at the end. Without `DATABASE_URL`, they are skipped on
a developer's machine and fail in the CI, which always provides one.
"""

import os
from collections.abc import Iterator

import pytest
from alembic import command
from sqlalchemy import Connection, Engine, create_engine, make_url
from sqlalchemy.orm import Session

from fanal.adapters.database.base import Base
from fanal.settings import Settings
from tests.adapters.database.utils import (
    DatabaseFactory,
    alembic_config,
    drop_database,
    recreate_database,
)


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


@pytest.fixture(scope="session")
def migrated_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a test database built by the migrations, as production is."""
    url = make_database("migrations")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture(scope="session")
def models_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a test database built from the models alone, to compare with the migrations."""
    engine = create_engine(make_database("models"))
    Base.metadata.create_all(engine)
    yield engine
    engine.dispose()


@pytest.fixture
def connection(migrated_engine: Engine) -> Iterator[Connection]:
    """Connection to the migrated database, whose changes are rolled back after the test."""
    with migrated_engine.connect() as test_connection:
        transaction = test_connection.begin()
        yield test_connection
        transaction.rollback()


@pytest.fixture
def session(connection: Connection) -> Iterator[Session]:
    """ORM session inside the transaction of the test: its commits stay uncommitted."""
    with Session(bind=connection, join_transaction_mode="create_savepoint") as test_session:
        yield test_session
