"""Tests of what the role of a member allows."""

import pytest

from fanal.domain.workspaces import (
    Role,
    can_manage_team,
    can_review_posts,
    can_write_posts,
    review_required,
)


@pytest.mark.parametrize(
    ("role", "allowed"), [(Role.ADMIN, True), (Role.EDITOR, True), (Role.VIEWER, False)]
)
def test_lets_every_role_but_viewer_write_posts(role: Role, allowed: bool) -> None:
    assert can_write_posts(role) is allowed


@pytest.mark.parametrize(
    ("role", "allowed"), [(Role.ADMIN, True), (Role.EDITOR, False), (Role.VIEWER, False)]
)
def test_lets_only_an_admin_manage_the_team(role: Role, allowed: bool) -> None:
    assert can_manage_team(role) is allowed


@pytest.mark.parametrize(
    ("role", "asked", "required"),
    [
        (Role.EDITOR, True, True),
        (Role.EDITOR, False, False),
        (Role.ADMIN, True, False),
        (Role.VIEWER, True, False),
        (Role.ADMIN, False, False),
    ],
)
def test_reviews_only_the_posts_of_an_editor(role: Role, asked: bool, required: bool) -> None:
    assert review_required(role=role, requires_review=asked) is required


@pytest.mark.parametrize(
    ("role", "allowed"), [(Role.ADMIN, True), (Role.EDITOR, False), (Role.VIEWER, False)]
)
def test_lets_only_an_admin_review_posts(role: Role, allowed: bool) -> None:
    assert can_review_posts(role) is allowed
