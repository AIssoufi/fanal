"""Databases of the tests of the tables: one built by the migrations, one by the models.

They are made on the Postgres server of `DATABASE_URL` by the fixtures of `tests/conftest.py`.
"""

from collections.abc import Iterator

import pytest
from alembic import command
from sqlalchemy import Connection, Engine, create_engine
from sqlalchemy.orm import Session

from fanal.adapters.database.base import Base
from tests.adapters.database.utils import DatabaseFactory, alembic_config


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
