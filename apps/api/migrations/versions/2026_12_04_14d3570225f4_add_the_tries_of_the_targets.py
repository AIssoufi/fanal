"""Add the tries of the targets

The failure screen of the PublishFailed mockup tells, for each account, how many times Fanal
tried to publish and when: « 5 tentatives entre 10 h 00 et 10 h 21 ». Each target counts the
tries since its post last went out, or was sent again, with the start of the first and of the
last. A target tried before keeps 0 tries and no times.

Revision ID: 14d3570225f4
Revises: c4d61c268dec
Create Date: 2026-12-04 19:57:42.677087
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "14d3570225f4"
down_revision: str | None = "c4d61c268dec"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "post_targets", sa.Column("attempts", sa.SmallInteger(), server_default="0", nullable=False)
    )
    op.add_column(
        "post_targets", sa.Column("first_attempt_at", sa.DateTime(timezone=True), nullable=True)
    )
    op.add_column(
        "post_targets", sa.Column("last_attempt_at", sa.DateTime(timezone=True), nullable=True)
    )


def downgrade() -> None:
    op.drop_column("post_targets", "last_attempt_at")
    op.drop_column("post_targets", "first_attempt_at")
    op.drop_column("post_targets", "attempts")
