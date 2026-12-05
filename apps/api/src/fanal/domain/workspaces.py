"""Workspaces and their members: the role of each member decides what they may do."""

from collections.abc import Iterable
from enum import StrEnum


class Role(StrEnum):
    """Role of a member in a workspace."""

    ADMIN = "admin"
    """Manages the team and the accounts, reviews and publishes."""
    EDITOR = "editor"
    """Writes and schedules posts, or submits them when their membership or one of the accounts of
    the post requires a review."""
    VIEWER = "viewer"
    """Reads the posts and the statistics, changes nothing."""


POST_WRITER_ROLES = frozenset({Role.ADMIN, Role.EDITOR})
"""Roles that may write, change and delete the posts of their workspace: every role but viewer."""


REVIEWED_ROLES = frozenset({Role.EDITOR})
"""Roles whose posts may go through a review: an admin publishes without one, a viewer writes
none."""


def can_write_posts(role: Role) -> bool:
    """Return whether a member with this role may write, change and delete posts."""
    return role in POST_WRITER_ROLES


def can_manage_team(role: Role) -> bool:
    """Return whether a member with this role may invite members and change their roles."""
    return role == Role.ADMIN


def can_review_posts(role: Role) -> bool:
    """Return whether a member with this role may approve a submitted post or ask for changes."""
    return role == Role.ADMIN


def review_required(*, role: Role, requires_review: bool) -> bool:
    """Return whether the posts of a member go through a review: an editor's only, when asked."""
    return requires_review and role in REVIEWED_ROLES


def post_review_required(
    *, role: Role, requires_review: bool, account_reviews: Iterable[bool], sent_back: bool = False
) -> bool:
    """Return whether a post goes through a review before it goes out.

    It does for an editor whose posts all go through one, for an editor who posts on an account
    whose settings ask a review of the posts of the editors, and for an editor whose post a
    review sent back, whatever its accounts are now. An admin publishes without one.

    Args:
        role: Role of the member who sends the post out.
        requires_review: Whether the membership of the member asks a review of all their posts.
        account_reviews: Whether each account of the post asks a review of the editors.
        sent_back: Whether an admin sent the post back with changes to make.
    """
    if role not in REVIEWED_ROLES:
        return False
    return requires_review or sent_back or any(account_reviews)
