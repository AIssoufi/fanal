"""Add the sign-in attempts and the persistent sessions

The API counts the failed sign-ins and the sign-ups in `auth_attempts`, so that their limits
hold across the instances of Cloud Run. A refresh token remembers whether the user chose to stay
signed in, which its replacements keep; the sessions opened before stay for the browser only. It
also tells when a renewal replaced it, apart from a sign-out: only a replaced token that comes
back closes every session of the user.

Revision ID: a2ccbc777d7b
Revises: 01c40b18ded4
Create Date: 2026-12-03 23:16:14.484713
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "a2ccbc777d7b"
down_revision: str | None = "01c40b18ded4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "auth_attempts",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column(
            "kind",
            sa.Enum(
                "login_failure_by_email",
                "login_failure_by_ip",
                "signup_by_ip",
                name="attempt_kind",
                native_enum=False,
                create_constraint=True,
            ),
            nullable=False,
        ),
        sa.Column("key_hash", sa.String(length=64), nullable=False),
        sa.Column("attempted_at", sa.DateTime(timezone=True), nullable=False),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_auth_attempts")),
    )
    op.create_index(
        op.f("ix_auth_attempts_attempted_at"), "auth_attempts", ["attempted_at"], unique=False
    )
    op.create_index(
        "ix_auth_attempts_kind_key_hash_attempted_at",
        "auth_attempts",
        ["kind", "key_hash", "attempted_at"],
        unique=False,
    )
    op.add_column(
        "refresh_tokens", sa.Column("replaced_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "refresh_tokens",
        sa.Column("persistent", sa.Boolean(), server_default=sa.text("false"), nullable=False),
    )


def downgrade() -> None:
    op.drop_column("refresh_tokens", "persistent")
    op.drop_column("refresh_tokens", "replaced_at")
    op.drop_index("ix_auth_attempts_kind_key_hash_attempted_at", table_name="auth_attempts")
    op.drop_index(op.f("ix_auth_attempts_attempted_at"), table_name="auth_attempts")
    op.drop_table("auth_attempts")
