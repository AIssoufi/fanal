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


def can_write_posts(role: Role) -> bool:
    """Return whether a member with this role may write, change and delete posts."""
    return role in POST_WRITER_ROLES
