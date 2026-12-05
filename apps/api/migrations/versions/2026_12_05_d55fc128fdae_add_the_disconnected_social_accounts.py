"""Add the disconnected status of the social accounts

An admin disconnects an account: Fanal forgets its token and lists it no more, but keeps the row
for the targets published on it and their statistics. The check constraint of the statuses gains
`disconnected`, and the column grows to its length.

Revision ID: d55fc128fdae
Revises: db19809abbaf
Create Date: 2026-12-05 04:05:56.294201
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "d55fc128fdae"
down_revision: str | None = "db19809abbaf"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

STATUS_CONSTRAINT = "ck_social_accounts_account_status"
"""Check constraint of the statuses of the accounts, which lists them."""

OLD_STATUSES = ("connected", "expired")
"""Statuses of an account before this migration."""

NEW_STATUSES = (*OLD_STATUSES, "disconnected")
"""Statuses of an account after it, with the disconnected accounts."""


def status_check(statuses: Sequence[str]) -> str:
    """Return the condition of the check constraint that allows these statuses."""
    return "status IN ({})".format(", ".join(f"'{status}'" for status in statuses))


def longest(statuses: Sequence[str]) -> int:
    """Return the length of the column that holds these statuses."""
    return max(len(status) for status in statuses)


def upgrade() -> None:
    op.drop_constraint(op.f(STATUS_CONSTRAINT), "social_accounts", type_="check")
    op.alter_column(
        "social_accounts",
        "status",
        type_=sa.String(length=longest(NEW_STATUSES)),
        existing_type=sa.String(length=longest(OLD_STATUSES)),
        existing_nullable=False,
        existing_server_default="connected",
    )
    op.create_check_constraint(
        op.f(STATUS_CONSTRAINT), "social_accounts", status_check(NEW_STATUSES)
    )


def downgrade() -> None:
    # A disconnected account has no token left: it becomes expired, to be reconnected.
    op.execute("UPDATE social_accounts SET status = 'expired' WHERE status = 'disconnected'")
    op.drop_constraint(op.f(STATUS_CONSTRAINT), "social_accounts", type_="check")
    op.alter_column(
        "social_accounts",
        "status",
        type_=sa.String(length=longest(OLD_STATUSES)),
        existing_type=sa.String(length=longest(NEW_STATUSES)),
        existing_nullable=False,
        existing_server_default="connected",
    )
    op.create_check_constraint(
        op.f(STATUS_CONSTRAINT), "social_accounts", status_check(OLD_STATUSES)
    )
