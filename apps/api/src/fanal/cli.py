"""Command line of the API, installed as `fanal` by `uv sync`.

`uv run fanal seed` writes the demo workspace, Maison Lumen, to the database of `DATABASE_URL`,
replacing the previous one. The dispatcher of the jobs joins it with the ticket T13.
"""

import argparse
import sys
from collections.abc import Sequence
from datetime import UTC, datetime

from psycopg.errors import UndefinedColumn, UndefinedTable
from sqlalchemy import create_engine
from sqlalchemy.exc import OperationalError, ProgrammingError
from sqlalchemy.orm import Session

from fanal.adapters.database.demo.catalog import WORKSPACE_NAME
from fanal.adapters.database.demo.planning import require_time_zone
from fanal.adapters.database.demo.seed import seed_demo
from fanal.settings import Settings

EXIT_SUCCESS = 0
EXIT_FAILURE = 1
"""Exit code of a command that could not do its work. A wrong option exits with 2 (argparse)."""

MISSING_SCHEMA_ERRORS = (UndefinedTable, UndefinedColumn)
"""Errors of a database whose migrations are not all applied."""

NOW_EXAMPLE = "2026-12-03T08:00+01:00"
"""Time of the `--now` option in the help: the "today" of the mockups, at 8 a.m. in Paris."""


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


def main(argv: Sequence[str] | None = None, *, settings: Settings | None = None) -> int:
    """Run the command line, with the arguments of the process by default.

    Returns:
        The exit code of the command.
    """
    arguments = build_parser().parse_args(argv)
    # The only subcommand so far: argparse refuses any other.
    now = arguments.now or datetime.now(UTC)
    return seed(settings=settings or Settings(), now=now)
