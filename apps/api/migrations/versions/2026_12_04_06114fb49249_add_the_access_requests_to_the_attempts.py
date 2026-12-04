"""Add the access requests to the attempts

A viewer who asks for the editor role sends an e-mail to an admin: the requests count against
their own limit in `auth_attempts`, whose check constraint lists the kinds of attempts. The
column keeps its length: the new kind is shorter than the longest one.

Revision ID: 06114fb49249
Revises: 14d3570225f4
Create Date: 2026-12-04 22:51:05.848786
"""

from collections.abc import Sequence

from alembic import op

revision: str = "06114fb49249"
down_revision: str | None = "14d3570225f4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

ATTEMPT_KIND_CONSTRAINT = "ck_auth_attempts_attempt_kind"
"""Check constraint of the kinds of attempts, which lists them."""

OLD_ATTEMPT_KINDS = (
    "login_failure_by_email",
    "login_failure_by_ip",
    "signup_by_ip",
    "password_reset_by_email",
    "password_reset_by_ip",
)
"""Kinds of attempts before this migration."""

NEW_ATTEMPT_KINDS = (*OLD_ATTEMPT_KINDS, "access_request_by_user")
"""Kinds of attempts after it, with the requests of the editor role."""


def attempt_kind_check(kinds: Sequence[str]) -> str:
    """Return the condition of the check constraint that allows these kinds of attempts."""
    return "kind IN ({})".format(", ".join(f"'{kind}'" for kind in kinds))


def upgrade() -> None:
    op.drop_constraint(op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", type_="check")
    op.create_check_constraint(
        op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", attempt_kind_check(NEW_ATTEMPT_KINDS)
    )


def downgrade() -> None:
    removed_kinds = attempt_kind_check(NEW_ATTEMPT_KINDS[len(OLD_ATTEMPT_KINDS) :])
    op.execute(f"DELETE FROM auth_attempts WHERE {removed_kinds}")  # noqa: S608 (constants)
    op.drop_constraint(op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", type_="check")
    op.create_check_constraint(
        op.f(ATTEMPT_KIND_CONSTRAINT), "auth_attempts", attempt_kind_check(OLD_ATTEMPT_KINDS)
    )
