"""Tests of the Alembic migrations: they build the schema of the models, and undo it."""

import io
from pathlib import Path

import pytest
from alembic import command
from alembic.autogenerate import compare_metadata
from alembic.migration import MigrationContext
from alembic.script import ScriptDirectory
from sqlalchemy import Engine, create_engine, inspect, text

from fanal.adapters.database.base import Base
from tests.adapters.database.utils import DatabaseFactory, alembic_config

SCHEMA_QUERIES = {
    "columns": """
        SELECT table_name, column_name, data_type, character_maximum_length, is_nullable,
            column_default
        FROM information_schema.columns
        WHERE table_schema = 'public' AND table_name <> 'alembic_version'
    """,
    "constraints": """
        SELECT conrelid::regclass::text, conname, contype, condeferrable, condeferred,
            pg_get_constraintdef(oid)
        FROM pg_constraint
        WHERE connamespace = 'public'::regnamespace
            AND conrelid::regclass::text <> 'alembic_version'
    """,
    "indexes": """
        SELECT tablename, indexname, indexdef
        FROM pg_indexes
        WHERE schemaname = 'public' AND tablename <> 'alembic_version'
    """,
}
"""What Postgres knows of a schema: columns, constraints (checks included) and indexes. The
order of the columns is left out: a later migration adds a column at the end of its table."""

UNUSED_URL = "postgresql+psycopg://fanal@localhost:5432/fanal"
"""URL that the SQL output of the migrations names but never connects to."""


def describe_schema(engine: Engine) -> dict[str, list[tuple[object, ...]]]:
    """Return the columns, constraints and indexes of the public schema, sorted."""
    with engine.connect() as connection:
        return {
            name: sorted(tuple(row) for row in connection.execute(text(query)))
            for name, query in SCHEMA_QUERIES.items()
        }


def test_keeps_a_single_line_of_migrations() -> None:
    script = ScriptDirectory.from_config(alembic_config(UNUSED_URL))

    assert len(script.get_heads()) == 1


def test_writes_the_sql_of_the_migrations_without_a_database() -> None:
    config = alembic_config(UNUSED_URL)
    output = io.StringIO()
    config.output_buffer = output

    command.upgrade(config, "head", sql=True)

    assert "CREATE TABLE posts" in output.getvalue()
    assert "CREATE INDEX ix_jobs_status_run_at" in output.getvalue()


def test_asks_for_a_database_when_none_is_set(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    monkeypatch.delenv("DATABASE_URL", raising=False)
    # Away from apps/api, so that the .env file of the developer gives no database either.
    monkeypatch.chdir(tmp_path)
    config = alembic_config("")

    with pytest.raises(RuntimeError, match="Set DATABASE_URL"):
        command.upgrade(config, "head", sql=True)


@pytest.mark.database
def test_builds_the_schema_of_the_models(migrated_engine: Engine, models_engine: Engine) -> None:
    migrated = describe_schema(migrated_engine)

    assert migrated == describe_schema(models_engine)
    assert len(migrated["indexes"]) > len(Base.metadata.tables)


@pytest.mark.database
def test_leaves_nothing_for_autogenerate_to_add(migrated_engine: Engine) -> None:
    with migrated_engine.connect() as connection:
        differences = compare_metadata(MigrationContext.configure(connection), Base.metadata)

    assert differences == []


@pytest.mark.database
def test_undoes_every_migration_and_runs_them_again(make_database: DatabaseFactory) -> None:
    url = make_database("downgrade")
    config = alembic_config(url)
    engine = create_engine(url)

    try:
        command.upgrade(config, "head")
        command.downgrade(config, "base")
        tables_after_downgrade = set(inspect(engine).get_table_names())
        command.upgrade(config, "head")
        tables_after_upgrade = set(inspect(engine).get_table_names())
    finally:
        engine.dispose()

    assert tables_after_downgrade == {"alembic_version"}
    assert tables_after_upgrade == {*Base.metadata.tables, "alembic_version"}
