"""Add the title of posts

The lists, the calendar and the review of the mockups name each post by a title that differs
from its text, such as "Fil : 5 étapes du verre soufflé". It stays empty until the author gives
one: the editor has no field for it yet.

Revision ID: 01c40b18ded4
Revises: 7822c43bc24a
Create Date: 2026-12-03 22:43:30.770750
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "01c40b18ded4"
down_revision: str | None = "7822c43bc24a"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.add_column("posts", sa.Column("title", sa.String(length=120), nullable=True))


def downgrade() -> None:
    op.drop_column("posts", "title")
