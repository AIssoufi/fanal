"""Declarative base of the tables, with the columns that most of them share."""

import uuid
from datetime import datetime
from enum import StrEnum

from sqlalchemy import DateTime, Enum, ForeignKey, MetaData, func
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

FIRST_COLUMNS = -10
"""Sort order of the id, first in each table."""

WORKSPACE_COLUMN = -5
"""Sort order of the workspace, right after the id."""

LAST_COLUMNS = 10
"""Sort order of the creation time, then of the change time, last in each table."""

NAMING_CONVENTION = {
    "ix": "ix_%(column_0_label)s",
    "uq": "uq_%(table_name)s_%(column_0_N_name)s",
    "ck": "ck_%(table_name)s_%(constraint_name)s",
    "fk": "fk_%(table_name)s_%(column_0_name)s_%(referred_table_name)s",
    "pk": "pk_%(table_name)s",
}
"""Names of the constraints and indexes, stable across databases, so that a migration can drop
or change one by its name."""


class Base(DeclarativeBase):
    """Base of every table of Fanal."""

    metadata = MetaData(naming_convention=NAMING_CONVENTION)


def text_enum[E: StrEnum](enum: type[E], name: str) -> Enum:
    """Store a domain enumeration as text with a check constraint, not as a Postgres type.

    A new value then takes a migration that replaces the constraint, which runs inside a
    transaction, unlike `ALTER TYPE ... ADD VALUE`.
    """
    return Enum(
        enum,
        name=name,
        native_enum=False,
        create_constraint=True,
        length=max(len(member.value) for member in enum),
        values_callable=lambda members: [member.value for member in members],
        validate_strings=True,
    )


class IdMixin:
    """UUID primary key, drawn by the API so that a row has its id before it is saved, or by
    Postgres for a row inserted in SQL."""

    id: Mapped[uuid.UUID] = mapped_column(
        primary_key=True,
        default=uuid.uuid4,
        server_default=func.gen_random_uuid(),
        sort_order=FIRST_COLUMNS,
    )


class CreatedAtMixin:
    """Time the row was created, in UTC."""

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), sort_order=LAST_COLUMNS
    )


class TimestampsMixin(CreatedAtMixin):
    """Times the row was created and last changed, in UTC."""

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        sort_order=LAST_COLUMNS + 1,
    )


def workspace_foreign_key() -> ForeignKey:
    """Link to the workspace of the row, which deleting the workspace deletes."""
    return ForeignKey("workspaces.id", ondelete="CASCADE")


class WorkspaceMixin:
    """Workspace that the row belongs to, indexed: every repository filters on it.

    A table whose unique constraint or composite index starts with `workspace_id` declares the
    column itself, without this index, which that constraint already provides.
    """

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        workspace_foreign_key(), index=True, sort_order=WORKSPACE_COLUMN
    )
