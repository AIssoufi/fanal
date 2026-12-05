"""Tests of what the role of a member allows."""

import pytest

from fanal.domain.workspaces import (
    Role,
    can_manage_team,
    can_review_posts,
    can_write_posts,
    post_review_required,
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
    ("role", "member_review", "account_reviews", "required"),
    [
        (Role.EDITOR, True, [], True),
        (Role.EDITOR, True, [False, False], True),
        (Role.EDITOR, False, [False, True], True),
        (Role.EDITOR, False, [True], True),
        (Role.EDITOR, False, [False, False], False),
        (Role.EDITOR, False, [], False),
        (Role.ADMIN, True, [True], False),
        (Role.ADMIN, False, [True, True], False),
        (Role.VIEWER, True, [True], False),
    ],
)
def test_reviews_a_post_of_an_editor_that_they_or_one_of_its_accounts_ask(
    role: Role, member_review: bool, account_reviews: list[bool], required: bool
) -> None:
    assert (
        post_review_required(
            role=role, requires_review=member_review, account_reviews=account_reviews
        )
        is required
    )


@pytest.mark.parametrize(("role", "required"), [(Role.EDITOR, True), (Role.ADMIN, False)])
def test_reviews_again_a_post_of_an_editor_that_a_review_sent_back(
    role: Role, required: bool
) -> None:
    assert (
        post_review_required(
            role=role, requires_review=False, account_reviews=[False], sent_back=True
        )
        is required
    )


def test_reads_the_reviews_of_the_accounts_from_any_iterable() -> None:
    reviews = (review for review in [False, True])

    assert post_review_required(role=Role.EDITOR, requires_review=False, account_reviews=reviews)


@pytest.mark.parametrize(
    ("role", "allowed"), [(Role.ADMIN, True), (Role.EDITOR, False), (Role.VIEWER, False)]
)
def test_lets_only_an_admin_review_posts(role: Role, allowed: bool) -> None:
    assert can_review_posts(role) is allowed
