"""Command line of the API, installed as `fanal` by `uv sync`.

`uv run fanal seed` writes the demo workspace, Maison Lumen, to the database of `DATABASE_URL`,
replacing the previous one. `uv run fanal recreate-database` empties the database of the
end-to-end journeys of the web app. `uv run fanal dispatch` runs the jobs that are due: it
publishes the scheduled posts through the Simulator and sends the e-mails. `uv run fanal
preview-emails` writes the seven e-mails in files, to read them in a browser.
"""

import argparse
import asyncio
import logging
import re
import sys
from collections.abc import Callable, Coroutine, Sequence
from datetime import UTC, date, datetime
from pathlib import Path
from typing import Any

from psycopg.errors import UndefinedColumn, UndefinedTable
from sqlalchemy import create_engine, make_url, text
from sqlalchemy.exc import ArgumentError, OperationalError, ProgrammingError
from sqlalchemy.orm import Session

from fanal.adapters.clock import SystemClock
from fanal.adapters.database.demo.catalog import WORKSPACE_NAME
from fanal.adapters.database.demo.planning import require_time_zone
from fanal.adapters.database.demo.seed import seed_demo
from fanal.adapters.database.engine import create_database_engine, create_session_factory
from fanal.adapters.database.repositories.accounts import SqlEmailAccounts
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.database.repositories.publishing import SqlPublishing
from fanal.adapters.database.repositories.stats import SqlStats
from fanal.adapters.email.preview import preview_emails
from fanal.adapters.security.token_cipher import draw_token_key
from fanal.application.emails.ports import EmailSender
from fanal.application.jobs.dispatch import DISPATCH_BATCH_SIZE, DispatchReport, dispatch_due_jobs
from fanal.application.jobs.services import DispatchServices
from fanal.application.media.ports import MediaFiles
from fanal.application.publishing.ports import Publisher
from fanal.application.stats.collect_stats import CollectReport, collect_daily_stats
from fanal.application.stats.ports import StatsServices, StatsSource
from fanal.composition import email_sender_of, media_files_of, simulator_of
from fanal.settings import Settings

EXIT_SUCCESS = 0
EXIT_FAILURE = 1
"""Exit code of a command that could not do its work. A wrong option exits with 2 (argparse)."""

MISSING_SCHEMA_ERRORS = (UndefinedTable, UndefinedColumn)
"""Errors of a database whose migrations are not all applied."""

NOW_EXAMPLE = "2026-12-03T08:00+01:00"
"""Time of the `--now` option in the help: the "today" of the mockups, at 8 a.m. in Paris."""

DAY_EXAMPLE = "2026-12-02"
"""Day of the `--day` option in the help: the day before the "today" of the mockups."""

PREVIEW_FOLDER = Path("email-previews")
"""Folder of the previews of the e-mails, ignored by git: `apps/api/email-previews` when the
command runs from `apps/api`."""

DISPOSABLE_DATABASE_NAME = re.compile(r"[a-z0-9_]+_e2e")
"""Databases that `recreate-database` may drop: lowercase letters, digits and underscores, ending
with `_e2e`, so that it never empties the database of a developer nor of production, and so that
the name is safe to write in SQL as is."""

LOG_FORMAT = "%(levelname)s %(name)s: %(message)s"
"""Format of the logs of `dispatch`, which hold the e-mails on a developer's machine and the
refusals of the Simulator."""

MAINTENANCE_DATABASE = "postgres"
"""Database of every Postgres server, which `recreate-database` connects to while it drops and
creates the other one."""


def parse_now(value: str) -> datetime:
    """Read the `--now` option: an ISO 8601 time with its offset to UTC.

    Raises:
        argparse.ArgumentTypeError: When the value is not such a time, so that argparse
            reports it and exits with 2.
    """
    try:
        return require_time_zone(datetime.fromisoformat(value))
    except ValueError as error:
        raise argparse.ArgumentTypeError(
            f"expected an ISO 8601 time with its offset, such as {NOW_EXAMPLE}: {value!r}"
        ) from error


def parse_day(value: str) -> date:
    """Read the `--day` option: an ISO 8601 date.

    Raises:
        argparse.ArgumentTypeError: When the value is not such a date, so that argparse reports
            it and exits with 2.
    """
    try:
        return date.fromisoformat(value)
    except ValueError as error:
        raise argparse.ArgumentTypeError(
            f"expected an ISO 8601 date, such as {DAY_EXAMPLE}: {value!r}"
        ) from error


def build_parser() -> argparse.ArgumentParser:
    """Return the parser of the command line and its subcommands."""
    parser = argparse.ArgumentParser(prog="fanal", description="Commands of the Fanal API.")
    commands = parser.add_subparsers(dest="command", required=True)
    seed_parser = commands.add_parser(
        "seed",
        help="write the demo workspace to the database",
        description=(
            f"Replace the demo workspace, {WORKSPACE_NAME}, in the database of DATABASE_URL: "
            "its members, social accounts and posts, dated from the time of the seed."
        ),
    )
    seed_parser.add_argument(
        "--now",
        type=parse_now,
        default=None,
        help=f"time to date the posts from, instead of the current time, such as {NOW_EXAMPLE}",
    )
    commands.add_parser(
        "recreate-database",
        help="empty the database of the end-to-end journeys",
        description=(
            "Drop the database of DATABASE_URL, then create it empty. Its name must end with "
            "_e2e, such as fanal_e2e: the database of the end-to-end journeys of the web app."
        ),
    )
    commands.add_parser(
        "token-key",
        help="print a new key for TOKEN_ENCRYPTION_KEY",
        description=(
            "Print a new random key that encrypts the tokens of the social networks, to set as "
            "TOKEN_ENCRYPTION_KEY. Changing the key of a database makes its tokens unreadable: "
            "the accounts then need to be reconnected."
        ),
    )
    commands.add_parser(
        "dispatch",
        help="run the jobs that are due",
        description=(
            f"Run the jobs that are due in the database of DATABASE_URL, {DISPATCH_BATCH_SIZE} "
            "at most: publish the scheduled posts through the Simulator, and send the e-mails "
            "through Resend with RESEND_API_KEY, or else write them in the logs. A job that "
            "fails is tried again after 1, 5, then 15 minutes. Exits with 1 when a job fails "
            "for good."
        ),
    )
    preview_parser = commands.add_parser(
        "preview-emails",
        help="write the seven e-mails in files, to read them",
        description=(
            "Write each of the seven e-mails, with the values of the Emails mockup, as an HTML "
            "page, a plain text and a MIME message that a mail client opens, then index.html, "
            "which links them. The logo and the links lead to WEB_APP_URL: run the web app to "
            "see the logo."
        ),
    )
    preview_parser.add_argument(
        "--folder",
        type=Path,
        default=PREVIEW_FOLDER,
        help=f"folder of the files, {PREVIEW_FOLDER} by default",
    )
    stats_parser = commands.add_parser(
        "collect-stats",
        help="collect the daily figures of the published posts",
        description=(
            "Ask the Simulator for the figures of one day, impressions and interactions, of each "
            "post published in the 90 days up to it, in the database of DATABASE_URL, and keep "
            "them in stats_daily, replacing those of an earlier run. Exits with 1 when a network "
            "does not give some."
        ),
    )
    stats_parser.add_argument(
        "--day",
        type=parse_day,
        default=None,
        help=f"day to collect, instead of the day before in UTC, such as {DAY_EXAMPLE}",
    )
    return parser


def seed(*, settings: Settings, now: datetime) -> int:
    """Write the demo workspace to the database of the settings, and report it.

    Returns:
        The exit code: 0 once the demo is written; 1 without a database, when it cannot be
        reached, or when its migrations are not all applied.
    """
    if not settings.database_url:
        print(
            "Set DATABASE_URL, in apps/api/.env or the environment, to seed the demo.",
            file=sys.stderr,
        )
        return EXIT_FAILURE
    engine = create_engine(settings.database_url)
    try:
        with Session(engine) as session, session.begin():
            summary = seed_demo(session, now=now)
    except OperationalError as error:
        print(f"Could not reach the database: {error.orig}", file=sys.stderr)
        return EXIT_FAILURE
    except ProgrammingError as error:
        if not isinstance(error.orig, MISSING_SCHEMA_ERRORS):
            raise
        print(
            "The database lacks tables or columns: run `uv run alembic upgrade head` first.",
            file=sys.stderr,
        )
        return EXIT_FAILURE
    finally:
        engine.dispose()
    print(
        f"Seeded the demo workspace {WORKSPACE_NAME}: {summary.members} members, "
        f"{summary.accounts} social accounts, {summary.posts} posts."
    )
    return EXIT_SUCCESS


def recreate_database(*, settings: Settings) -> int:
    """Drop the database of the settings, then create it empty, and report it.

    Only a database whose name ends with `_e2e` is dropped. The command connects meanwhile to the
    `postgres` database of the same server, and closes the connections still open on the dropped
    one, such as those of an API that a previous run left behind.

    Returns:
        The exit code: 0 once the database is empty; 1 without a database, for any other name,
        or when the server cannot be reached.
    """
    if not settings.database_url:
        print(
            "Set DATABASE_URL, in apps/api/.env or the environment, to recreate a database.",
            file=sys.stderr,
        )
        return EXIT_FAILURE
    try:
        url = make_url(settings.database_url)
    except ArgumentError:
        print("DATABASE_URL is not a database URL.", file=sys.stderr)
        return EXIT_FAILURE
    name = url.database or ""
    if not DISPOSABLE_DATABASE_NAME.fullmatch(name):
        print(
            f"Refusing to recreate {name!r}: only a database whose name ends with _e2e, made of "
            "lowercase letters, digits and underscores, is dropped.",
            file=sys.stderr,
        )
        return EXIT_FAILURE
    server = create_engine(url.set(database=MAINTENANCE_DATABASE), isolation_level="AUTOCOMMIT")
    try:
        with server.connect() as connection:
            connection.execute(text(f"DROP DATABASE IF EXISTS {name} WITH (FORCE)"))
            connection.execute(text(f"CREATE DATABASE {name}"))
    except OperationalError as error:
        print(f"Could not reach the database server: {error.orig}", file=sys.stderr)
        return EXIT_FAILURE
    finally:
        server.dispose()
    print(f"Recreated the empty database {name}.")
    return EXIT_SUCCESS


async def run_due_jobs(
    *,
    database_url: str,
    web_app_url: str,
    sender: EmailSender,
    publisher: Publisher,
    media_files: MediaFiles,
) -> DispatchReport:
    """Run the jobs that are due in a database, then close its connections."""
    engine = create_database_engine(database_url)
    try:
        async with create_session_factory(engine)() as session:
            services = DispatchServices(
                jobs=SqlJobs(session),
                publishing=SqlPublishing(session),
                publisher=publisher,
                sender=sender,
                accounts=SqlEmailAccounts(session),
                media_files=media_files,
                clock=SystemClock(),
                unit_of_work=session,
                web_app_url=web_app_url,
            )
            return await dispatch_due_jobs(services=services)
    finally:
        await engine.dispose()


def describe_report(report: DispatchReport) -> str:
    """Return the line that `dispatch` prints once done.

    Example:
        "Ran 3 jobs: 2 done, 0 skipped, 1 to try again, 0 failed."
    """
    total = report.done + report.skipped + report.retried + report.failed
    return (
        f"Ran {total} jobs: {report.done} done, {report.skipped} skipped, "
        f"{report.retried} to try again, {report.failed} failed."
    )


def run_on_database[T](
    *, settings: Settings, purpose: str, task: Callable[[str], Coroutine[Any, Any, T]]
) -> T | None:
    """Run a task on the database of the settings, or tell on the error output why it could not.

    Args:
        settings: Settings of the API, with the address of the database.
        purpose: What the task does, for the message without a database: « dispatch the jobs ».
        task: Runs the task on the address of the database.

    Returns:
        What the task returned; none without a database, when it cannot be reached, or when its
        migrations are not all applied.
    """
    if not settings.database_url:
        print(
            f"Set DATABASE_URL, in apps/api/.env or the environment, to {purpose}.",
            file=sys.stderr,
        )
        return None
    logging.basicConfig(level=logging.INFO, format=LOG_FORMAT)
    try:
        return asyncio.run(task(settings.database_url))
    except OperationalError as error:
        print(f"Could not reach the database: {error.orig}", file=sys.stderr)
        return None
    except ProgrammingError as error:
        if not isinstance(error.orig, MISSING_SCHEMA_ERRORS):
            raise
        print(
            "The database lacks tables or columns: run `uv run alembic upgrade head` first.",
            file=sys.stderr,
        )
        return None


def dispatch(
    *,
    settings: Settings,
    sender: EmailSender | None = None,
    publisher: Publisher | None = None,
) -> int:
    """Run the jobs that are due in the database of the settings, and report it.

    Args:
        settings: Settings of the API, with the database, the address of the web app and the
            behavior of the Simulator.
        sender: Delivers the e-mails; the one of the settings by default, Resend with
            `RESEND_API_KEY`, the logs without it.
        publisher: Publishes the posts; the Simulator of the settings by default.

    Returns:
        The exit code: 0 once every due job ran or waits for its next try; 1 when one failed for
        good, without a database, when it cannot be reached, or when its migrations are not all
        applied.
    """
    report = run_on_database(
        settings=settings,
        purpose="dispatch the jobs",
        task=lambda database_url: run_due_jobs(
            database_url=database_url,
            web_app_url=settings.web_app_url,
            sender=sender or email_sender_of(settings),
            publisher=publisher or simulator_of(settings),
            media_files=media_files_of(settings),
        ),
    )
    if report is None:
        return EXIT_FAILURE
    print(describe_report(report))
    return EXIT_FAILURE if report.failed else EXIT_SUCCESS


async def run_stats_collection(
    *, database_url: str, source: StatsSource, day: date | None
) -> CollectReport:
    """Collect the figures of a day in a database, then close its connections."""
    engine = create_database_engine(database_url)
    try:
        async with create_session_factory(engine)() as session:
            services = StatsServices(
                stats=SqlStats(session), source=source, clock=SystemClock(), unit_of_work=session
            )
            return await collect_daily_stats(services=services, day=day)
    finally:
        await engine.dispose()


def describe_collection(report: CollectReport) -> str:
    """Return the line that `collect-stats` prints once done.

    Example:
        "Collected the figures of 2026-12-04 for 37 posts, 1 missing."
    """
    return (
        f"Collected the figures of {report.day.isoformat()} for {report.collected} posts, "
        f"{report.failed} missing."
    )


def collect_stats(
    *, settings: Settings, day: date | None = None, source: StatsSource | None = None
) -> int:
    """Collect the figures of a day for the posts published in the 90 days up to it, and report
    it.

    Args:
        settings: Settings of the API, with the database and the behavior of the Simulator.
        day: Day to collect; the day before, in UTC, by default.
        source: Gives the figures of the posts; the Simulator of the settings by default.

    Returns:
        The exit code: 0 once every figure is kept; 1 when a network did not give some, without a
        database, when it cannot be reached, or when its migrations are not all applied.
    """
    report = run_on_database(
        settings=settings,
        purpose="collect the statistics",
        task=lambda database_url: run_stats_collection(
            database_url=database_url, source=source or simulator_of(settings), day=day
        ),
    )
    if report is None:
        return EXIT_FAILURE
    print(describe_collection(report))
    return EXIT_FAILURE if report.failed else EXIT_SUCCESS


def preview(*, settings: Settings, folder: Path) -> int:
    """Write the previews of the seven e-mails and print the address of their index.

    Returns:
        The exit code of the command.
    """
    index = preview_emails(folder=folder, web_app_url=settings.web_app_url)
    print(f"Previews of the e-mails: {index.resolve().as_uri()}")
    return EXIT_SUCCESS


def main(argv: Sequence[str] | None = None, *, settings: Settings | None = None) -> int:
    """Run the command line, with the arguments of the process by default.

    Returns:
        The exit code of the command.
    """
    arguments = build_parser().parse_args(argv)
    if arguments.command == "token-key":
        print(draw_token_key())
        return 0
    command_settings = settings or Settings()
    if arguments.command == "recreate-database":
        return recreate_database(settings=command_settings)
    if arguments.command == "dispatch":
        return dispatch(settings=command_settings)
    if arguments.command == "collect-stats":
        return collect_stats(settings=command_settings, day=arguments.day)
    if arguments.command == "preview-emails":
        return preview(settings=command_settings, folder=arguments.folder)
    now = arguments.now or datetime.now(UTC)
    return seed(settings=command_settings, now=now)
