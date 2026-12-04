"""Tests of `fanal recreate-database` and `fanal dispatch` on the Postgres server of
`DATABASE_URL`."""

import logging
from collections.abc import Iterator
from datetime import UTC, datetime

import pytest
from alembic import command
from sqlalchemy import Engine, create_engine, delete, insert, inspect, make_url, select, text

from fanal.adapters.database.models import Job
from fanal.application.emails.messages import password_reset_payload
from fanal.cli import main
from fanal.domain.jobs import JobStatus
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config, drop_database

pytestmark = pytest.mark.database

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the password reset link of the e-mail of the tests."""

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


@pytest.fixture(scope="module")
def dispatch_url(make_database: DatabaseFactory) -> str:
    """URL of a migrated database whose jobs the tests of `dispatch` add."""
    url = make_database("cli_dispatch")
    command.upgrade(alembic_config(url), "head")
    return url


@pytest.fixture
def jobs_engine(dispatch_url: str) -> Iterator[Engine]:
    """Engine on that database, whose jobs are deleted after the test."""
    engine = create_engine(dispatch_url)
    yield engine
    with engine.begin() as connection:
        connection.execute(delete(Job))
    engine.dispose()


def add_job(engine: Engine, payload: dict[str, str]) -> None:
    """Add a `send_email` job, due since the start of December."""
    with engine.begin() as connection:
        connection.execute(
            insert(Job).values(
                kind="send_email", payload=payload, run_at=datetime(2026, 12, 1, tzinfo=UTC)
            )
        )


def test_writes_the_due_e_mails_in_the_logs(
    jobs_engine: Engine,
    settings: Settings,
    capsys: pytest.CaptureFixture[str],
    caplog: pytest.LogCaptureFixture,
) -> None:
    caplog.set_level(logging.INFO, logger="fanal.adapters.email")
    add_job(
        jobs_engine,
        password_reset_payload(to="camille@maisonlumen.fr", name="Camille", token=TOKEN),
    )
    url = jobs_engine.url.render_as_string(hide_password=False)

    exit_code = main(["dispatch"], settings=settings.model_copy(update={"database_url": url}))

    assert exit_code == 0
    assert capsys.readouterr().out == "Ran 1 jobs: 1 done, 0 skipped, 0 to try again, 0 failed.\n"
    [record] = caplog.records
    assert f"/mot-de-passe-oublie?jeton={TOKEN}" in record.getMessage()
    with jobs_engine.connect() as connection:
        assert connection.scalar(select(Job.status)) == JobStatus.DONE


def test_exits_with_1_when_an_e_mail_fails(
    jobs_engine: Engine, settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    add_job(jobs_engine, {"template": "unknown"})
    url = jobs_engine.url.render_as_string(hide_password=False)

    exit_code = main(["dispatch"], settings=settings.model_copy(update={"database_url": url}))

    assert exit_code == 1
    assert capsys.readouterr().out == "Ran 1 jobs: 0 done, 0 skipped, 0 to try again, 1 failed.\n"
    with jobs_engine.connect() as connection:
        assert connection.scalar(select(Job.status)) == JobStatus.FAILED


def test_asks_for_the_migrations_before_dispatching(
    make_database: DatabaseFactory, settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    url = make_database("cli_empty")

    exit_code = main(["dispatch"], settings=settings.model_copy(update={"database_url": url}))

    assert exit_code == 1
    assert "uv run alembic upgrade head" in capsys.readouterr().err
