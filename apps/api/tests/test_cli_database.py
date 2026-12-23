"""Tests of `fanal recreate-database`, `fanal dispatch` and `fanal collect-stats` on the Postgres
server of `DATABASE_URL`."""

import logging
import uuid
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import UTC, date, datetime

import pytest
from alembic import command
from sqlalchemy import Engine, create_engine, delete, insert, inspect, make_url, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.models import (
    Job,
    Post,
    PostTarget,
    SocialAccount,
    StatsDaily,
    User,
    Workspace,
)
from fanal.adapters.publishers.simulator_stats import simulated_figures
from fanal.application.emails.messages import password_reset_payload
from fanal.application.jobs.ports import JobPayload
from fanal.application.stats.ports import StatsError, StatsRequest
from fanal.cli import collect_stats, main
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures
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
    """Engine on that database, whose jobs and users are deleted after the test."""
    engine = create_engine(dispatch_url)
    yield engine
    with engine.begin() as connection:
        connection.execute(delete(Job))
        connection.execute(delete(User))
    engine.dispose()


def add_user(engine: Engine) -> uuid.UUID:
    """Add the user whom the e-mails of the tests are sent to."""
    with engine.begin() as connection:
        return connection.execute(
            insert(User).values(email="camille@maisonlumen.fr", name="Camille").returning(User.id)
        ).scalar_one()


def add_job(engine: Engine, payload: JobPayload) -> None:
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
        password_reset_payload(
            to="camille@maisonlumen.fr",
            recipient_id=add_user(jobs_engine),
            name="Camille",
            token=TOKEN,
        ),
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


@pytest.fixture
def published_target(dispatch_url: str) -> Iterator[tuple[Engine, str]]:
    """A LinkedIn post of Maison Lumen published on December 1, deleted after the test with its
    workspace: the engine of its database, and its id on the network."""
    engine = create_engine(dispatch_url)
    with Session(engine) as session:
        workspace = Workspace(name="Maison Lumen")
        session.add(workspace)
        session.flush()
        account = SocialAccount(
            workspace_id=workspace.id,
            network=Network.LINKEDIN,
            display_name="Maison Lumen",
            handle="@maisonlumen",
        )
        post = Post(workspace_id=workspace.id, body="Coulisses", status=PostStatus.PUBLISHED)
        session.add_all([account, post])
        session.flush()
        session.add(
            PostTarget(
                workspace_id=workspace.id,
                post_id=post.id,
                social_account_id=account.id,
                status=TargetStatus.PUBLISHED,
                external_id="sim-linkedin-0123456789abcdef",
                published_at=datetime(2026, 12, 1, 10, 0, tzinfo=UTC),
            )
        )
        workspace_id = workspace.id
        session.commit()
    yield engine, "sim-linkedin-0123456789abcdef"
    with engine.begin() as connection:
        connection.execute(delete(Workspace).where(Workspace.id == workspace_id))
    engine.dispose()


def test_collects_the_figures_of_the_day_asked(
    published_target: tuple[Engine, str], settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    engine, external_id = published_target
    url = engine.url.render_as_string(hide_password=False)
    settings = settings.model_copy(update={"database_url": url})

    exit_codes = [main(["collect-stats", "--day", "2026-12-02"], settings=settings) for _ in "ab"]

    assert exit_codes == [0, 0]
    assert capsys.readouterr().out == (
        "Collected the figures of 2026-12-02 for 1 posts, 0 missing.\n" * 2
    )
    expected = simulated_figures(external_id=external_id, network=Network.LINKEDIN, age_days=1)
    with engine.connect() as connection:
        rows = connection.execute(
            select(StatsDaily.day, StatsDaily.impressions, StatsDaily.interactions)
        ).all()
    assert [tuple(row) for row in rows] == [
        (date(2026, 12, 2), expected.impressions, expected.interactions)
    ]


@dataclass
class SilentSource:
    """Connector whose networks give no figure."""

    async def fetch_stats(self, request: StatsRequest) -> DailyFigures:
        raise StatsError(request.external_id)


def test_exits_with_1_when_a_network_gives_no_figure(
    published_target: tuple[Engine, str], settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    engine, _ = published_target
    url = engine.url.render_as_string(hide_password=False)
    settings = settings.model_copy(update={"database_url": url})

    exit_code = collect_stats(settings=settings, day=date(2026, 12, 2), source=SilentSource())

    assert exit_code == 1
    assert (
        capsys.readouterr().out == "Collected the figures of 2026-12-02 for 0 posts, 1 missing.\n"
    )


def test_asks_for_the_migrations_before_collecting(
    make_database: DatabaseFactory, settings: Settings, capsys: pytest.CaptureFixture[str]
) -> None:
    url = make_database("cli_stats_empty")

    exit_code = main(["collect-stats"], settings=settings.model_copy(update={"database_url": url}))

    assert exit_code == 1
    assert "uv run alembic upgrade head" in capsys.readouterr().err
