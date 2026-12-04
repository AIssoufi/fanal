"""Tests of the statuses of a post and of the actions that move it between them."""

from itertools import product

import pytest

from fanal.domain.posts import (
    TRANSITIONS,
    PostAction,
    PostStatus,
    PostTransitionError,
    TargetStatus,
    allowed_actions,
    is_editable,
    next_status,
    normalize_thread,
    normalize_title,
    settled_action,
)

ALLOWED = [
    (status, action, target)
    for status, actions in TRANSITIONS.items()
    for action, target in actions.items()
]
"""Every permitted move: status, action and the status it leads to."""

REFUSED = [
    (status, action)
    for status, action in product(PostStatus, PostAction)
    if action not in TRANSITIONS[status]
]
"""Every action that a status does not allow."""


def reachable_from(start: PostStatus) -> set[PostStatus]:
    """Return the statuses that a post in `start` can reach, `start` included."""
    reached = {start}
    pending = [start]
    while pending:
        for target in TRANSITIONS[pending.pop()].values():
            if target not in reached:
                reached.add(target)
                pending.append(target)
    return reached


def test_every_status_has_its_transitions() -> None:
    assert set(TRANSITIONS) == set(PostStatus)


@pytest.mark.parametrize(
    ("status", "action", "target"),
    [
        (PostStatus.DRAFT, PostAction.SUBMIT, PostStatus.PENDING_REVIEW),
        (PostStatus.DRAFT, PostAction.SCHEDULE, PostStatus.SCHEDULED),
        (PostStatus.PENDING_REVIEW, PostAction.APPROVE, PostStatus.SCHEDULED),
        (PostStatus.PENDING_REVIEW, PostAction.REQUEST_CHANGES, PostStatus.CHANGES_REQUESTED),
        (PostStatus.CHANGES_REQUESTED, PostAction.SUBMIT, PostStatus.PENDING_REVIEW),
        (PostStatus.SCHEDULED, PostAction.UNSCHEDULE, PostStatus.DRAFT),
        (PostStatus.SCHEDULED, PostAction.PUBLISH, PostStatus.PUBLISHED),
        (PostStatus.SCHEDULED, PostAction.FAIL, PostStatus.FAILED),
        (PostStatus.FAILED, PostAction.RETRY, PostStatus.SCHEDULED),
    ],
)
def test_moves_a_post_to_the_status_of_the_action(
    status: PostStatus, action: PostAction, target: PostStatus
) -> None:
    assert next_status(status, action) is target


def test_lists_every_permitted_move() -> None:
    assert len(ALLOWED) == 9


@pytest.mark.parametrize(("status", "action"), REFUSED)
def test_refuses_an_action_that_the_status_does_not_allow(
    status: PostStatus, action: PostAction
) -> None:
    with pytest.raises(PostTransitionError) as raised:
        next_status(status, action)

    assert raised.value.status is status
    assert raised.value.action is action


def test_names_the_status_and_the_action_in_the_error() -> None:
    with pytest.raises(PostTransitionError, match="A draft post cannot publish"):
        next_status(PostStatus.DRAFT, PostAction.PUBLISH)


def test_refuses_to_publish_twice() -> None:
    with pytest.raises(PostTransitionError):
        next_status(PostStatus.PUBLISHED, PostAction.PUBLISH)


def test_refuses_to_schedule_a_post_waiting_for_its_review() -> None:
    with pytest.raises(PostTransitionError):
        next_status(PostStatus.PENDING_REVIEW, PostAction.SCHEDULE)


@pytest.mark.parametrize(
    ("status", "actions"),
    [
        (PostStatus.DRAFT, {PostAction.SUBMIT, PostAction.SCHEDULE}),
        (PostStatus.PENDING_REVIEW, {PostAction.APPROVE, PostAction.REQUEST_CHANGES}),
        (PostStatus.CHANGES_REQUESTED, {PostAction.SUBMIT}),
        (PostStatus.SCHEDULED, {PostAction.UNSCHEDULE, PostAction.PUBLISH, PostAction.FAIL}),
        (PostStatus.FAILED, {PostAction.RETRY}),
        (PostStatus.PUBLISHED, set()),
    ],
)
def test_lists_the_actions_of_a_status(status: PostStatus, actions: set[PostAction]) -> None:
    assert allowed_actions(status) == actions


def test_reaches_every_status_from_a_draft() -> None:
    assert reachable_from(PostStatus.DRAFT) == set(PostStatus)


@pytest.mark.parametrize("status", list(PostStatus))
def test_leaves_no_post_stuck_before_its_publishing(status: PostStatus) -> None:
    assert PostStatus.PUBLISHED in reachable_from(status)


def test_follows_a_review_that_asks_for_changes() -> None:
    actions = [
        PostAction.SUBMIT,
        PostAction.REQUEST_CHANGES,
        PostAction.SUBMIT,
        PostAction.APPROVE,
        PostAction.PUBLISH,
    ]
    status = PostStatus.DRAFT

    for action in actions:
        status = next_status(status, action)

    assert status is PostStatus.PUBLISHED


def test_sends_a_failed_post_again() -> None:
    status = next_status(PostStatus.SCHEDULED, PostAction.FAIL)

    assert next_status(status, PostAction.RETRY) is PostStatus.SCHEDULED


def test_stores_the_statuses_under_the_names_of_the_architecture() -> None:
    assert [status.value for status in PostStatus] == [
        "draft",
        "pending_review",
        "changes_requested",
        "scheduled",
        "published",
        "failed",
    ]


@pytest.mark.parametrize(
    ("status", "editable"),
    [
        (PostStatus.DRAFT, True),
        (PostStatus.CHANGES_REQUESTED, True),
        (PostStatus.PENDING_REVIEW, False),
        (PostStatus.SCHEDULED, False),
        (PostStatus.PUBLISHED, False),
        (PostStatus.FAILED, False),
    ],
)
def test_lets_the_team_change_only_the_drafts_and_the_posts_sent_back(
    status: PostStatus, editable: bool
) -> None:
    assert is_editable(status) is editable


@pytest.mark.parametrize(
    ("title", "stored"),
    [
        ("  Live depuis l’atelier ", "Live depuis l’atelier"),
        ("Bonne année 2027", "Bonne année 2027"),
        ("\t\n", None),
        ("", None),
        (None, None),
    ],
)
def test_stores_a_title_without_its_blanks(title: str | None, stored: str | None) -> None:
    assert normalize_title(title) == stored


@pytest.mark.parametrize(
    ("thread", "stored"),
    [
        (["Étape 2", "Étape 3"], ("Étape 2", "Étape 3")),
        (["  Étape 2 ", "", "\t\n", "Étape 3"], ("  Étape 2 ", "Étape 3")),
        (["   "], ()),
        ([], ()),
        (("Étape 2",), ("Étape 2",)),
    ],
)
def test_stores_a_thread_without_its_blank_messages(
    thread: list[str] | tuple[str, ...], stored: tuple[str, ...]
) -> None:
    assert normalize_thread(thread) == stored


PUBLISHED = TargetStatus.PUBLISHED
FAILED = TargetStatus.FAILED
PENDING = TargetStatus.PENDING


@pytest.mark.parametrize(
    ("statuses", "action"),
    [
        ([PUBLISHED], PostAction.PUBLISH),
        ([PUBLISHED, PUBLISHED, PUBLISHED], PostAction.PUBLISH),
        ([FAILED], PostAction.FAIL),
        ([PUBLISHED, FAILED], PostAction.FAIL),
        ([FAILED, FAILED], PostAction.FAIL),
    ],
)
def test_settles_a_post_once_every_target_is_settled(
    statuses: list[TargetStatus], action: PostAction
) -> None:
    assert settled_action(statuses) is action


@pytest.mark.parametrize(
    "statuses", [[], [PENDING], [PUBLISHED, PENDING], [FAILED, PENDING, PUBLISHED]]
)
def test_waits_while_a_target_is_pending_or_without_targets(
    statuses: list[TargetStatus],
) -> None:
    assert settled_action(statuses) is None
