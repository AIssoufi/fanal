"""Tests of `fanal recreate-database` on the Postgres server of `DATABASE_URL`."""

import pytest
from sqlalchemy import Engine, create_engine, inspect, make_url, text

from fanal.cli import main
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, drop_database

pytestmark = pytest.mark.database

E2E_SUFFIX = "cli_e2e"
"""Suffix of the test database, whose name then ends with `_e2e` as the command requires."""


def test_recreates_the_database_empty(
    make_database: DatabaseFactory, settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    url = make_database(E2E_SUFFIX)
    engine = create_engine(url)
    with engine.begin() as connection:
        connection.execute(text("CREATE TABLE left_by_a_run (id integer)"))
    engine.dispose()

    exit_code = main(
        ["recreate-database"], settings=settings.model_copy(update={"database_url": url})
    )

    assert exit_code == 0
    assert "Recreated the empty database" in capsys.readouterr().out
    engine = create_engine(url)
    try:
        assert inspect(engine).get_table_names() == []
    finally:
        engine.dispose()


def test_closes_the_connections_left_open_on_the_database(
    make_database: DatabaseFactory, settings: Settings
) -> None:
    url = make_database(E2E_SUFFIX)
    engine = create_engine(url)
    left_open = engine.connect()
    left_open.execute(text("SELECT 1"))

    exit_code = main(
        ["recreate-database"], settings=settings.model_copy(update={"database_url": url})
    )

    assert exit_code == 0
    # The server closed that connection: forget it without talking to the server.
    left_open.invalidate()
    engine.dispose()


def test_creates_the_database_when_it_does_not_exist(
    make_database: DatabaseFactory, server: Engine, settings: Settings
) -> None:
    url = make_database(E2E_SUFFIX)
    drop_database(server=server, name=make_url(url).database or "")

    exit_code = main(
        ["recreate-database"], settings=settings.model_copy(update={"database_url": url})
    )

    assert exit_code == 0
    engine = create_engine(url)
    try:
        assert inspect(engine).get_table_names() == []
    finally:
        engine.dispose()
