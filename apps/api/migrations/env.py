"""Environment of the Alembic migrations: the tables to compare with, and the database to change.

The database comes from `DATABASE_URL`, or from the `database_url` attribute of the Alembic
configuration, which the tests set to reach their own database.
"""

from logging.config import fileConfig

from alembic import context
from sqlalchemy import Connection, create_engine, pool

from fanal.adapters.database import models  # noqa: F401 (registers every table on Base.metadata)
from fanal.adapters.database.base import Base
from fanal.settings import Settings

config = context.config

# The tests keep their own logging: they run the migrations without configuring a logger.
if config.config_file_name is not None and config.attributes.get("configure_logger", True):
    fileConfig(config.config_file_name, disable_existing_loggers=False)

target_metadata = Base.metadata
"""Every table of `models`, which this module imports for that purpose."""


class MissingDatabaseUrlError(RuntimeError):
    """The migrations have no database to run on."""

    def __init__(self) -> None:
        super().__init__(
            "Set DATABASE_URL, in apps/api/.env or the environment, to run the migrations."
        )


def get_database_url() -> str:
    """Return the database of the migrations: the configuration first, then the settings.

    Raises:
        MissingDatabaseUrlError: When neither gives a database.
    """
    configured: str | None = config.attributes.get("database_url")
    url = configured or Settings().database_url
    if not url:
        raise MissingDatabaseUrlError
    return url


def run_migrations(connection: Connection) -> None:
    """Run the pending migrations on an open connection, in one transaction."""
    context.configure(connection=connection, target_metadata=target_metadata)
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_offline() -> None:
    """Write the SQL of the migrations instead of running it (`alembic upgrade head --sql`)."""
    context.configure(
        url=get_database_url(),
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    """Connect to the database and run the pending migrations."""
    engine = create_engine(get_database_url(), poolclass=pool.NullPool)
    try:
        with engine.connect() as connection:
            run_migrations(connection)
    finally:
        engine.dispose()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
