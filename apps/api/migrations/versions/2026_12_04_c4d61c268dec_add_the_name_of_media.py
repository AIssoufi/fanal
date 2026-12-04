"""Add the name of media

The library of the MediaPicker mockup names each media, such as "Suspension Opaline": the name
of the uploaded file, without its extension. A media saved before gets an empty name.

Revision ID: c4d61c268dec
Revises: a8a8c2eedab7
Create Date: 2026-12-04 16:55:42.895908
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "c4d61c268dec"
down_revision: str | None = "a8a8c2eedab7"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column(
        "media",
        sa.Column("name", sa.String(length=255), nullable=False, server_default=""),
    )
    op.alter_column("media", "name", server_default=None)


def downgrade() -> None:
    op.drop_column("media", "name")
