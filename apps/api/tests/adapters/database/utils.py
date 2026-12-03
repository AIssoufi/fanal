"""Helpers of the database tests: the Alembic configuration and the test databases."""

import re
from collections.abc import Callable
from pathlib import Path

from alembic.config import Config
from sqlalchemy import Engine, text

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
