"""Add the proofs of an account deletion

A member who signs in with Google proves who they are with Google before they delete their account.
The proof is stored hashed, and serves once.

The e-mails that failed for good before Fanal could delete an account kept the address and the
names of their payload: they now keep their template alone, as those that fail from now on.

Revision ID: c4a9d2f6e817
Revises: 7c1e5a90b3d2
Create Date: 2026-12-23 14:20:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c4a9d2f6e817"
down_revision: str | None = "7c1e5a90b3d2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "account_deletion_proofs",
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
            name=op.f("fk_account_deletion_proofs_user_id_users"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_account_deletion_proofs")),
        sa.UniqueConstraint("token_hash", name=op.f("uq_account_deletion_proofs_token_hash")),
    )
    op.create_index(
        op.f("ix_account_deletion_proofs_user_id"),
        "account_deletion_proofs",
        ["user_id"],
        unique=False,
    )
    op.execute(
        """
        UPDATE jobs
        SET payload = jsonb_build_object('template', payload -> 'template'),
            last_error = regexp_replace(
                last_error,
                '[^[:space:]@<>"''(),;:]+@[^[:space:]@<>"''(),;:]+',
                '[address]',
                'g'
            )
        WHERE kind = 'send_email' AND status = 'failed'
        """
    )


def downgrade() -> None:
    # The content of the failed e-mails is gone for good: only the table is undone.
    op.drop_index(op.f("ix_account_deletion_proofs_user_id"), table_name="account_deletion_proofs")
    op.drop_table("account_deletion_proofs")
