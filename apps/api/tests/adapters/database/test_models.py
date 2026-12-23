"""Tests of the tables as the models declare them, without a database."""

from enum import StrEnum

import pytest
from sqlalchemy import Enum, Index, PrimaryKeyConstraint, Table, UniqueConstraint

from fanal.adapters.database import models
from fanal.adapters.database.base import Base, text_enum
from fanal.domain.attempts import AttemptKind
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus, RepeatRule, ReviewDecision, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.workspaces import Role

TABLES = {
    "workspaces",
    "users",
    "memberships",
    "invitations",
    "refresh_tokens",
    "password_resets",
    "account_deletion_proofs",
    "auth_attempts",
    "social_accounts",
    "account_connections",
    "posts",
    "thread_items",
    "post_targets",
    "media",
    "post_media",
    "reviews",
    "submissions",
    "jobs",
    "stats_daily",
}
"""Tables of the "Base de données" section of docs/architecture.md."""

TABLES_WITHOUT_WORKSPACE = {
    "workspaces",
    "users",
    "refresh_tokens",
    "password_resets",
    "account_deletion_proofs",
    "auth_attempts",
}
"""Tables above the workspaces: a user may belong to several, and their sessions, password reset
links and sign-in attempts with them."""

ENUM_COLUMNS: list[tuple[str, str, type[StrEnum]]] = [
    ("memberships", "role", Role),
    ("invitations", "role", Role),
    ("social_accounts", "network", Network),
    ("social_accounts", "status", AccountStatus),
    ("posts", "status", PostStatus),
    ("posts", "repeat_rule", RepeatRule),
    ("post_targets", "status", TargetStatus),
    ("reviews", "decision", ReviewDecision),
    ("jobs", "status", JobStatus),
    ("auth_attempts", "kind", AttemptKind),
]
"""Columns that hold a value of a domain enumeration."""


def leading_columns(table: Table) -> list[tuple[str, ...]]:
    """Return the columns of each index of a table: its indexes, unique constraints and key."""
    indexed: list[tuple[str, ...]] = [
        tuple(column.name for column in index.columns) for index in table.indexes
    ]
    indexed.extend(
        tuple(column.name for column in constraint.columns)
        for constraint in table.constraints
        if isinstance(constraint, UniqueConstraint | PrimaryKeyConstraint)
    )
    return indexed


def is_indexed(table: Table, columns: tuple[str, ...]) -> bool:
    """Tell whether an index of the table starts with these columns, so that it serves them."""
    return any(indexed[: len(columns)] == columns for indexed in leading_columns(table))


def test_declares_the_tables_of_the_architecture() -> None:
    assert set(Base.metadata.tables) == TABLES


def test_exports_a_model_per_table() -> None:
    tables = {getattr(models, name).__table__.name for name in models.__all__}

    assert tables == TABLES


@pytest.mark.parametrize("name", sorted(TABLES - TABLES_WITHOUT_WORKSPACE))
def test_links_each_business_table_to_a_workspace(name: str) -> None:
    table = Base.metadata.tables[name]

    assert "workspace_id" in table.columns
    assert is_indexed(table, ("workspace_id",))


@pytest.mark.parametrize("name", sorted(TABLES_WITHOUT_WORKSPACE))
def test_keeps_the_tables_above_the_workspaces_without_one(name: str) -> None:
    assert "workspace_id" not in Base.metadata.tables[name].columns


def test_requires_a_workspace_except_on_a_job() -> None:
    nullable = {
        name
        for name, table in Base.metadata.tables.items()
        if "workspace_id" in table.columns and table.columns["workspace_id"].nullable
    }

    assert nullable == {"jobs"}


@pytest.mark.parametrize(
    ("name", "columns"),
    [
        (table.name, tuple(element.parent.name for element in key.elements))
        for table in Base.metadata.sorted_tables
        for key in table.foreign_key_constraints
    ],
)
def test_indexes_every_foreign_key(name: str, columns: tuple[str, ...]) -> None:
    assert is_indexed(Base.metadata.tables[name], columns)


@pytest.mark.parametrize(
    ("name", "columns"),
    [("jobs", ("status", "run_at")), ("posts", ("workspace_id", "scheduled_at"))],
)
def test_declares_the_indexes_of_the_architecture(name: str, columns: tuple[str, ...]) -> None:
    indexes: set[Index] = Base.metadata.tables[name].indexes

    assert columns in {tuple(column.name for column in index.columns) for index in indexes}


@pytest.mark.parametrize(("name", "column", "enum"), ENUM_COLUMNS)
def test_stores_an_enumeration_as_its_values(name: str, column: str, enum: type[StrEnum]) -> None:
    column_type = Base.metadata.tables[name].columns[column].type

    assert isinstance(column_type, Enum)
    assert column_type.enums == [member.value for member in enum]
    assert column_type.native_enum is False


def test_sizes_an_enumeration_column_for_its_longest_value() -> None:
    column_type = text_enum(PostStatus, "post_status")

    assert column_type.length == len("changes_requested")


@pytest.mark.parametrize("name", sorted(TABLES))
def test_starts_each_table_with_its_key(name: str) -> None:
    table = Base.metadata.tables[name]
    first = next(iter(table.columns))

    assert first.primary_key
