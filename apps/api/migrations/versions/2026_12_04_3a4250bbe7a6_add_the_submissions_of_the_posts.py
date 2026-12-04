"""Add the submissions of the posts

An editor whose posts go through a review submits a post to the admins (T16): each submission is
kept, with its member and its time, for the history of the post and the e-mail of the decision.
A post deleted takes its submissions with it; a member who deletes their account leaves them,
without a name.

Revision ID: 3a4250bbe7a6
Revises: 06114fb49249
Create Date: 2026-12-04 23:35:47.657908
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "3a4250bbe7a6"
down_revision: str | None = "06114fb49249"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table(
        "submissions",
        sa.Column("id", sa.Uuid(), server_default=sa.text("gen_random_uuid()"), nullable=False),
        sa.Column("workspace_id", sa.Uuid(), nullable=False),
        sa.Column("post_id", sa.Uuid(), nullable=False),
        sa.Column("submitter_id", sa.Uuid(), nullable=True),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(
            ["post_id"], ["posts.id"], name=op.f("fk_submissions_post_id_posts"), ondelete="CASCADE"
        ),
        sa.ForeignKeyConstraint(
            ["submitter_id"],
            ["users.id"],
            name=op.f("fk_submissions_submitter_id_users"),
            ondelete="SET NULL",
        ),
        sa.ForeignKeyConstraint(
            ["workspace_id"],
            ["workspaces.id"],
            name=op.f("fk_submissions_workspace_id_workspaces"),
            ondelete="CASCADE",
        ),
        sa.PrimaryKeyConstraint("id", name=op.f("pk_submissions")),
    )
    op.create_index(op.f("ix_submissions_post_id"), "submissions", ["post_id"], unique=False)
    op.create_index(
        op.f("ix_submissions_submitter_id"), "submissions", ["submitter_id"], unique=False
    )
    op.create_index(
        op.f("ix_submissions_workspace_id"), "submissions", ["workspace_id"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_submissions_workspace_id"), table_name="submissions")
    op.drop_index(op.f("ix_submissions_submitter_id"), table_name="submissions")
    op.drop_index(op.f("ix_submissions_post_id"), table_name="submissions")
    op.drop_table("submissions")
