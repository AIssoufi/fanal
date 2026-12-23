"""Helpers of the database tests: the Alembic configuration and the test databases."""

import re
from collections.abc import AsyncIterator, Callable
from contextlib import asynccontextmanager
from pathlib import Path

import anyio
from alembic.config import Config
from sqlalchemy import Engine, text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine

API_ROOT = Path(__file__).resolve().parents[3]
"""Folder of the API project, which holds `alembic.ini`."""

DATABASE_NAME = re.compile(r"[a-z0-9_]+")
"""Database names that the tests create: lowercase letters, digits and underscores only."""

type DatabaseFactory = Callable[[str], str]
"""Creates an empty test database from a suffix of its name, and returns its URL."""


def alembic_config(database_url: str) -> Config:
    """Return the Alembic configuration of the project, set to run on this database."""
    config = Config(API_ROOT / "alembic.ini")
    config.attributes["database_url"] = database_url
    config.attributes["configure_logger"] = False
    return config


def check_database_name(name: str) -> str:
    """Return `name` when it is safe to write in SQL as is.

    Raises:
        ValueError: When the name holds anything but lowercase letters, digits and underscores.
    """
    if not DATABASE_NAME.fullmatch(name):
        raise ValueError(f"Unexpected test database name: {name!r}")
    return name


def drop_database(*, server: Engine, name: str) -> None:
    """Drop the database `name` if it exists, closing its connections."""
    with server.connect() as connection:
        connection.execute(
            text(f"DROP DATABASE IF EXISTS {check_database_name(name)} WITH (FORCE)")
        )


def recreate_database(*, server: Engine, name: str) -> None:
    """Drop the database `name` if it exists, then create it empty."""
    drop_database(server=server, name=name)
    with server.connect() as connection:
        connection.execute(text(f"CREATE DATABASE {check_database_name(name)}"))


@asynccontextmanager
async def rolled_back_session(engine: Engine) -> AsyncIterator[AsyncSession]:
    """Open an async session on the database of `engine`, inside a transaction rolled back at
    the end: the commits of the code under test only release savepoints."""
    async_engine = create_async_engine(engine.url.render_as_string(hide_password=False))
    async with async_engine.connect() as connection:
        transaction = await connection.begin()
        async with AsyncSession(
            bind=connection, join_transaction_mode="create_savepoint"
        ) as session:
            yield session
        await transaction.rollback()
    await async_engine.dispose()


async def backend_pid(session: AsyncSession) -> int:
    """Return the id of the Postgres process that serves a session."""
    pid = await session.scalar(text("SELECT pg_backend_pid()"))
    assert isinstance(pid, int)
    return pid


async def wait_until_blocked(*, engine: AsyncEngine, pid: int) -> None:
    """Wait until a Postgres process waits for the lock of another one; fail after five seconds."""
    with anyio.fail_after(5):
        async with engine.connect() as connection:
            while not await connection.scalar(
                text("SELECT cardinality(pg_blocking_pids(:pid)) > 0"), {"pid": pid}
            ):
                await connection.execute(text("SELECT pg_sleep(0.02)"))
