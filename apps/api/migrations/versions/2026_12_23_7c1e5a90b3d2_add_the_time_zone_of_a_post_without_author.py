"""Add the time zone of a post without author

A daily post keeps its time of the day in the time zone of its author. Once they deleted their
account, `posts.time_zone` tells it in their place.

Revision ID: 7c1e5a90b3d2
Revises: 291bd6802bda
Create Date: 2026-12-23 09:10:00.000000
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "7c1e5a90b3d2"
down_revision: str | None = "291bd6802bda"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("posts", sa.Column("time_zone", sa.String(length=64), nullable=True))


def downgrade() -> None:
    op.drop_column("posts", "time_zone")
