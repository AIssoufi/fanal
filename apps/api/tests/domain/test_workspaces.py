"""Tests of what the role of a member allows."""

import pytest

from fanal.domain.workspaces import Role, can_write_posts


@pytest.mark.parametrize(
    ("role", "allowed"), [(Role.ADMIN, True), (Role.EDITOR, True), (Role.VIEWER, False)]
)
def test_lets_every_role_but_viewer_write_posts(role: Role, allowed: bool) -> None:
    assert can_write_posts(role) is allowed
