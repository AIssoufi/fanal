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
