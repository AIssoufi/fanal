"""Command line of the API, installed as `fanal` by `uv sync`.

`uv run fanal seed` writes the demo workspace, Maison Lumen, to the database of `DATABASE_URL`,
replacing the previous one. `uv run fanal recreate-database` empties the database of the
end-to-end journeys of the web app. `uv run fanal dispatch` sends the e-mails whose jobs are due;
the ticket T13 makes it run the other jobs too.
"""

import argparse
import asyncio
import logging
import re
import sys
from collections.abc import Sequence
from datetime import UTC, datetime

from psycopg.errors import UndefinedColumn, UndefinedTable
from sqlalchemy import create_engine, make_url, text
from sqlalchemy.exc import ArgumentError, OperationalError, ProgrammingError
from sqlalchemy.orm import Session

from fanal.adapters.clock import SystemClock
from fanal.adapters.database.demo.catalog import WORKSPACE_NAME
from fanal.adapters.database.demo.planning import require_time_zone
from fanal.adapters.database.demo.seed import seed_demo
from fanal.adapters.database.engine import create_database_engine, create_session_factory
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.application.emails.ports import EmailSender, EmailServices
from fanal.application.emails.send_due_emails import (
    DISPATCH_BATCH_SIZE,
    EmailReport,
    send_due_emails,
)
from fanal.settings import Settings

EXIT_SUCCESS = 0
EXIT_FAILURE = 1
"""Exit code of a command that could not do its work. A wrong option exits with 2 (argparse)."""

MISSING_SCHEMA_ERRORS = (UndefinedTable, UndefinedColumn)
"""Errors of a database whose migrations are not all applied."""

NOW_EXAMPLE = "2026-12-03T08:00+01:00"
"""Time of the `--now` option in the help: the "today" of the mockups, at 8 a.m. in Paris."""

DISPOSABLE_DATABASE_NAME = re.compile(r"[a-z0-9_]+_e2e")
"""Databases that `recreate-database` may drop: lowercase letters, digits and underscores, ending
with `_e2e`, so that it never empties the database of a developer nor of production, and so that
the name is safe to write in SQL as is."""

LOG_FORMAT = "%(levelname)s %(name)s: %(message)s"
"""Format of the logs of `dispatch`, which hold the e-mails on a developer's machine."""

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
        "dispatch",
        help="send the e-mails whose jobs are due",
        description=(
            f"Send the e-mails whose jobs are due in the database of DATABASE_URL, "
            f"{DISPATCH_BATCH_SIZE} at most, by writing them in the logs: the delivery by Resend "
            "comes with the ticket T05c, the other jobs with the ticket T13. Exits with 1 when "
            "an e-mail fails."
        ),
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


async def send_emails(*, database_url: str, web_app_url: str, sender: EmailSender) -> EmailReport:
    """Send the e-mails whose jobs are due in a database, then close its connections."""
    engine = create_database_engine(database_url)
    try:
        async with create_session_factory(engine)() as session:
            services = EmailServices(
                jobs=SqlJobs(session),
                sender=sender,
                clock=SystemClock(),
                unit_of_work=session,
                web_app_url=web_app_url,
            )
            return await send_due_emails(services=services)
    finally:
        await engine.dispose()


def dispatch(*, settings: Settings, sender: EmailSender | None = None) -> int:
    """Send the e-mails whose jobs are due in the database of the settings, and report it.

    Args:
        settings: Settings of the API, with the database and the address of the web app.
        sender: Delivers the e-mails; the logs by default.

    Returns:
        The exit code: 0 once every due e-mail is sent; 1 when one failed, without a database,
        when it cannot be reached, or when its migrations are not all applied.
    """
    if not settings.database_url:
        print(
            "Set DATABASE_URL, in apps/api/.env or the environment, to dispatch the jobs.",
            file=sys.stderr,
        )
        return EXIT_FAILURE
    logging.basicConfig(level=logging.INFO, format=LOG_FORMAT)
    try:
        report = asyncio.run(
            send_emails(
                database_url=settings.database_url,
                web_app_url=settings.web_app_url,
                sender=sender or LoggingEmailSender(),
            )
        )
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
    print(f"Sent {report.sent} e-mails, {report.failed} failed.")
    return EXIT_FAILURE if report.failed else EXIT_SUCCESS


def main(argv: Sequence[str] | None = None, *, settings: Settings | None = None) -> int:
    """Run the command line, with the arguments of the process by default.

    Returns:
        The exit code of the command.
    """
    arguments = build_parser().parse_args(argv)
    command_settings = settings or Settings()
    if arguments.command == "recreate-database":
        return recreate_database(settings=command_settings)
    if arguments.command == "dispatch":
        return dispatch(settings=command_settings)
    now = arguments.now or datetime.now(UTC)
    return seed(settings=command_settings, now=now)
