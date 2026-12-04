"""Workspaces and their members: the role of each member decides what they may do."""

from enum import StrEnum


class Role(StrEnum):
    """Role of a member in a workspace."""

    ADMIN = "admin"
    """Manages the team and the accounts, reviews and publishes."""
    EDITOR = "editor"
    """Writes and schedules posts, or submits them when their membership requires a review."""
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
