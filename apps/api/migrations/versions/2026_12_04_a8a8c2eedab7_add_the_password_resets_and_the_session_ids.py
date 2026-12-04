"""Add the password resets and the sessions of the refresh tokens

A user who forgot their password receives a link, whose hash `password_resets` keeps for an hour.
The requests of links count against their own limits in `auth_attempts`. A user knows when they
last chose their password: for the accounts made before, at their creation.

The refresh tokens that replace one another now share the id and the start time of their
session, which the access tokens carry. Each token issued before is its own session, started
when it was issued.

Revision ID: a8a8c2eedab7
Revises: a2ccbc777d7b
Create Date: 2026-12-04 03:46:03.995000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a8a8c2eedab7"
down_revision: str | None = "a2ccbc777d7b"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ATTEMPT_KIND_CONSTRAINT = "ck_auth_attempts_attempt_kind"
"""Check constraint of the kinds of attempts, which lists them."""

OLD_ATTEMPT_KINDS = ("login_failure_by_email", "login_failure_by_ip", "signup_by_ip")
"""Kinds of attempts before this migration."""

NEW_ATTEMPT_KINDS = (*OLD_ATTEMPT_KINDS, "password_reset_by_email", "password_reset_by_ip")
"""Kinds of attempts after it, with the requests of password reset links."""


def attempt_kind_check(kinds: Sequence[str]) -> str:
    """Return the condition of the check constraint that allows these kinds of attempts."""
    return "kind IN ({})".format(", ".join(f"'{kind}'" for kind in kinds))


def longest(kinds: Sequence[str]) -> int:
    """Return the length of the longest kind, which the column holds."""
    return max(len(kind) for kind in kinds)


def upgrade() -> None:
    op.create_table(
        "password_resets",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column("token_hash", sa.String(length=64), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_password_resets_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_password_resets")),
        sa.UniqueConstraint("token_hash", name=op.f("uq_password_resets_token_hash")),
    )
    op.create_index(
        op.f("ix_password_resets_user_id"), "password_resets", ["user_id"], unique=False
    )

    op.drop_constraint(op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", type_="check")
    op.alter_column(
        "auth_attempts",
        "kind",
        existing_type=sa.String(length=longest(OLD_ATTEMPT_KINDS)),
        type_=sa.String(length=longest(NEW_ATTEMPT_KINDS)),
        existing_nullable=False,
    )
    op.create_check_constraint(
        op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", attempt_kind_check(NEW_ATTEMPT_KINDS)
    )

    op.add_column("refresh_tokens", sa.Column("session_id", sa.Uuid(), nullable=True))
    op.add_column(
        "refresh_tokens",
        sa.Column("session_started_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.execute("UPDATE refresh_tokens SET session_id = id, session_started_at = created_at")
    op.alter_column("refresh_tokens", "session_id", nullable=False)
    op.alter_column("refresh_tokens", "session_started_at", nullable=False)
    op.create_index(
        op.f("ix_refresh_tokens_session_id"), "refresh_tokens", ["session_id"], unique=False
    )

    op.add_column(
        "users",
        sa.Column(
            "password_changed_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=True,
        ),
    )
    op.execute("UPDATE users SET password_changed_at = created_at")
    op.alter_column("users", "password_changed_at", nullable=False)


def downgrade() -> None:
    op.drop_column("users", "password_changed_at")
    op.drop_index(op.f("ix_refresh_tokens_session_id"), table_name="refresh_tokens")
    op.drop_column("refresh_tokens", "session_started_at")
    op.drop_column("refresh_tokens", "session_id")

    removed_kinds = attempt_kind_check(NEW_ATTEMPT_KINDS[len(OLD_ATTEMPT_KINDS) :])
    op.execute(f"DELETE FROM auth_attempts WHERE {removed_kinds}")  # noqa: S608 (constants)
    op.drop_constraint(op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", type_="check")
    op.alter_column(
        "auth_attempts",
        "kind",
        existing_type=sa.String(length=longest(NEW_ATTEMPT_KINDS)),
        type_=sa.String(length=longest(OLD_ATTEMPT_KINDS)),
        existing_nullable=False,
    )
    op.create_check_constraint(
        op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", attempt_kind_check(OLD_ATTEMPT_KINDS)
    )

    op.drop_index(op.f("ix_password_resets_user_id"), table_name="password_resets")
    op.drop_table("password_resets")
