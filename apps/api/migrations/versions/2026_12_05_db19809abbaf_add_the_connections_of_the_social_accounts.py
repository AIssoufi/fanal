"""Add the connections of the social accounts

An admin who connects a social account goes to the network and comes back with a code. Until
then, `account_connections` keeps the connection for ten minutes: the hash of its state, the PKCE
verifier encrypted, the address to come back to, and the account it reconnects, if any.

Revision ID: db19809abbaf
Revises: 3a4250bbe7a6
Create Date: 2026-12-05 02:25:53.059519
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "db19809abbaf"
down_revision: str | None = "3a4250bbe7a6"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "account_connections",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("workspace_id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column(
            "network",
            sa.Enum(
                "facebook",
                "linkedin",
                "youtube",
                "tiktok",
                "x",
                name="network",
                native_enum=False,
                create_constraint=True,
            ),
            nullable=False,
        ),
        sa.Column("account_id", sa.Uuid(), nullable=True),
        sa.Column("state_hash", sa.String(length=64), nullable=False),
        sa.Column("code_verifier_encrypted", sa.LargeBinary(), nullable=False),
        sa.Column("redirect_uri", sa.String(length=2048), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["account_id"],
            ["social_accounts.id"],
            name=op.f("fk_account_connections_account_id_social_accounts"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["user_id"],
            ["users.id"],
            name=op.f("fk_account_connections_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.ForeignKeyConstraint(
            ["workspace_id"],
            ["workspaces.id"],
            name=op.f("fk_account_connections_workspace_id_workspaces"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_account_connections")),
        sa.UniqueConstraint("state_hash", name=op.f("uq_account_connections_state_hash")),
    )
    op.create_index(
        op.f("ix_account_connections_account_id"),
        "account_connections",
        ["account_id"],
        unique=False,
    )
    op.create_index(
        op.f("ix_account_connections_expires_at"),
        "account_connections",
        ["expires_at"],
        unique=False,
    )
    op.create_index(
        op.f("ix_account_connections_user_id"), "account_connections", ["user_id"], unique=False
    )
    op.create_index(
        op.f("ix_account_connections_workspace_id"),
        "account_connections",
        ["workspace_id"],
        unique=False,
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_account_connections_workspace_id"), table_name="account_connections")
    op.drop_index(op.f("ix_account_connections_user_id"), table_name="account_connections")
    op.drop_index(op.f("ix_account_connections_expires_at"), table_name="account_connections")
    op.drop_index(op.f("ix_account_connections_account_id"), table_name="account_connections")
    op.drop_table("account_connections")
