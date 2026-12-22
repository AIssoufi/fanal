"""Tests of the statuses of a post, of the actions that move it between them, and of the date
of the next post of a daily post."""

from datetime import UTC, datetime, timedelta
from itertools import product
from zoneinfo import ZoneInfo

import pytest

from fanal.domain.posts import (
    DECISION_STATUSES,
    TRANSITIONS,
    MoveRefusal,
    PostAction,
    PostStatus,
    PostTransitionError,
    ReviewDecision,
    TargetStatus,
    allowed_actions,
    can_cancel_decision,
    is_editable,
    move_refusal,
    next_daily_date,
    next_status,
    normalize_review_comment,
    normalize_thread,
    normalize_title,
    settled_action,
)
from fanal.domain.workspaces import Role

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
        (PostStatus.FAILED, PostAction.UNSCHEDULE, PostStatus.DRAFT),
    ],
)
def test_moves_a_post_to_the_status_of_the_action(
    status: PostStatus, action: PostAction, target: PostStatus
) -> None:
    assert next_status(status, action) is target


def test_lists_every_permitted_move() -> None:
    assert len(ALLOWED) == 10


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
        (PostStatus.FAILED, {PostAction.RETRY, PostAction.UNSCHEDULE}),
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


PARIS = ZoneInfo("Europe/Paris")

NEW_YORK = ZoneInfo("America/New_York")

TEN_IN_PARIS = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""10 a.m. in Paris on Thursday 3 December 2026, in winter time."""


@pytest.mark.parametrize(
    ("published_after", "expected"),
    [
        (timedelta(0), TEN_IN_PARIS + timedelta(days=1)),
        (timedelta(minutes=36), TEN_IN_PARIS + timedelta(days=1)),
        (timedelta(days=1) - timedelta(seconds=1), TEN_IN_PARIS + timedelta(days=1)),
        (timedelta(days=1), TEN_IN_PARIS + timedelta(days=2)),
        (timedelta(days=3, hours=5), TEN_IN_PARIS + timedelta(days=4)),
        (timedelta(days=365), TEN_IN_PARIS + timedelta(days=366)),
        (-timedelta(hours=2), TEN_IN_PARIS + timedelta(days=1)),
    ],
    ids=[
        "on time",
        "after its last try",
        "a second before the next day",
        "at the time of the next day",
        "days late",
        "a year late",
        "before its date",
    ],
)
def test_comes_back_on_the_first_day_still_to_come(
    published_after: timedelta, expected: datetime
) -> None:
    now = TEN_IN_PARIS + published_after

    assert next_daily_date(scheduled_at=TEN_IN_PARIS, now=now, time_zone=PARIS) == expected


@pytest.mark.parametrize(
    ("scheduled_at", "time_zone", "expected"),
    [
        # Paris goes to summer time on 29 March 2026: 10 a.m. is then 8 a.m. in UTC.
        (datetime(2026, 3, 28, 9, 0, tzinfo=UTC), PARIS, datetime(2026, 3, 29, 8, 0, tzinfo=UTC)),
        # And back to winter time on 25 October 2026.
        (datetime(2026, 10, 24, 8, 0, tzinfo=UTC), PARIS, datetime(2026, 10, 25, 9, 0, tzinfo=UTC)),
        # 2:30 a.m. does not exist in Paris on 29 March 2026: the post comes at 3:30.
        (datetime(2026, 3, 28, 1, 30, tzinfo=UTC), PARIS, datetime(2026, 3, 29, 1, 30, tzinfo=UTC)),
        # 2:30 a.m. comes twice in Paris on 25 October 2026: the post takes the first.
        (
            datetime(2026, 10, 24, 0, 30, tzinfo=UTC),
            PARIS,
            datetime(2026, 10, 25, 0, 30, tzinfo=UTC),
        ),
        # New York changes on 14 March 2027, two weeks before Paris.
        (
            datetime(2027, 3, 13, 15, 0, tzinfo=UTC),
            NEW_YORK,
            datetime(2027, 3, 14, 14, 0, tzinfo=UTC),
        ),
        (datetime(2027, 3, 13, 15, 0, tzinfo=UTC), PARIS, datetime(2027, 3, 14, 15, 0, tzinfo=UTC)),
    ],
    ids=[
        "summer time",
        "winter time",
        "skipped hour",
        "doubled hour",
        "zone of the author",
        "zone of paris that week",
    ],
)
def test_keeps_the_time_of_the_day_in_its_time_zone(
    scheduled_at: datetime, time_zone: ZoneInfo, expected: datetime
) -> None:
    now = scheduled_at + timedelta(minutes=1)

    next_date = next_daily_date(scheduled_at=scheduled_at, now=now, time_zone=time_zone)

    assert next_date == expected
    assert next_date.utcoffset() == timedelta(0)


def test_reads_a_date_of_another_offset_in_its_time_zone() -> None:
    in_new_york = TEN_IN_PARIS.astimezone(NEW_YORK)

    next_date = next_daily_date(scheduled_at=in_new_york, now=TEN_IN_PARIS, time_zone=PARIS)

    assert next_date == TEN_IN_PARIS + timedelta(days=1)


@pytest.mark.parametrize(
    ("comment", "stored"),
    [
        ("  Ajoutez le prix. ", "Ajoutez le prix."),
        ("Ligne 1\nLigne 2", "Ligne 1\nLigne 2"),
        ("\t\n", None),
        ("", None),
    ],
)
def test_stores_a_review_comment_without_its_blanks(comment: str, stored: str | None) -> None:
    assert normalize_review_comment(comment) == stored


DECIDED_AT = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the decision of the tests."""

PLANNED_AT = DECIDED_AT + timedelta(days=1)
"""Planned date of the post of the tests, a day after the decision."""


def test_gives_each_decision_its_status() -> None:
    assert DECISION_STATUSES == {
        ReviewDecision.APPROVED: PostStatus.SCHEDULED,
        ReviewDecision.CHANGES_REQUESTED: PostStatus.CHANGES_REQUESTED,
    }


@pytest.mark.parametrize("decision", list(ReviewDecision))
def test_cancels_a_decision_on_a_post_as_it_left_it(decision: ReviewDecision) -> None:
    assert can_cancel_decision(
        decision=decision,
        decided_at=DECIDED_AT,
        status=DECISION_STATUSES[decision],
        changed_at=DECIDED_AT,
        scheduled_at=PLANNED_AT,
        now=DECIDED_AT + timedelta(minutes=5),
    )


@pytest.mark.parametrize(
    ("decision", "status"),
    [
        (decision, status)
        for decision, status in product(ReviewDecision, PostStatus)
        if status is not DECISION_STATUSES[decision]
    ],
)
def test_keeps_a_decision_once_the_post_left_its_status(
    decision: ReviewDecision, status: PostStatus
) -> None:
    assert not can_cancel_decision(
        decision=decision,
        decided_at=DECIDED_AT,
        status=status,
        changed_at=DECIDED_AT,
        scheduled_at=PLANNED_AT,
        now=DECIDED_AT,
    )


@pytest.mark.parametrize("decision", list(ReviewDecision))
@pytest.mark.parametrize(
    "shift", [timedelta(microseconds=1), timedelta(days=1), -timedelta(seconds=1)]
)
def test_keeps_a_decision_once_the_post_changed_since(
    decision: ReviewDecision, shift: timedelta
) -> None:
    assert not can_cancel_decision(
        decision=decision,
        decided_at=DECIDED_AT,
        status=DECISION_STATUSES[decision],
        changed_at=DECIDED_AT + shift,
        scheduled_at=PLANNED_AT,
        now=DECIDED_AT,
    )


@pytest.mark.parametrize(
    ("now", "expected"),
    [
        (PLANNED_AT - timedelta(microseconds=1), True),
        (PLANNED_AT, False),
        (PLANNED_AT + timedelta(hours=1), False),
    ],
)
def test_cancels_an_approval_only_before_its_date(now: datetime, expected: bool) -> None:
    assert (
        can_cancel_decision(
            decision=ReviewDecision.APPROVED,
            decided_at=DECIDED_AT,
            status=PostStatus.SCHEDULED,
            changed_at=DECIDED_AT,
            scheduled_at=PLANNED_AT,
            now=now,
        )
        is expected
    )


def test_keeps_an_approval_without_a_date() -> None:
    assert not can_cancel_decision(
        decision=ReviewDecision.APPROVED,
        decided_at=DECIDED_AT,
        status=PostStatus.SCHEDULED,
        changed_at=DECIDED_AT,
        scheduled_at=None,
        now=DECIDED_AT,
    )


@pytest.mark.parametrize("scheduled_at", [None, DECIDED_AT - timedelta(days=1)])
def test_cancels_a_request_of_changes_whatever_the_date(scheduled_at: datetime | None) -> None:
    assert can_cancel_decision(
        decision=ReviewDecision.CHANGES_REQUESTED,
        decided_at=DECIDED_AT,
        status=PostStatus.CHANGES_REQUESTED,
        changed_at=DECIDED_AT,
        scheduled_at=scheduled_at,
        now=DECIDED_AT + timedelta(days=3),
    )


MOVE_REFUSALS: dict[tuple[PostStatus, Role], MoveRefusal | None] = {
    (PostStatus.DRAFT, Role.ADMIN): None,
    (PostStatus.DRAFT, Role.EDITOR): None,
    (PostStatus.CHANGES_REQUESTED, Role.ADMIN): None,
    (PostStatus.CHANGES_REQUESTED, Role.EDITOR): None,
    (PostStatus.PENDING_REVIEW, Role.ADMIN): None,
    (PostStatus.PENDING_REVIEW, Role.EDITOR): MoveRefusal.ADMIN_ONLY,
    (PostStatus.SCHEDULED, Role.ADMIN): None,
    (PostStatus.SCHEDULED, Role.EDITOR): None,
    (PostStatus.PUBLISHED, Role.ADMIN): MoveRefusal.PUBLISHED,
    (PostStatus.PUBLISHED, Role.EDITOR): MoveRefusal.PUBLISHED,
    (PostStatus.FAILED, Role.ADMIN): MoveRefusal.FAILED,
    (PostStatus.FAILED, Role.EDITOR): MoveRefusal.FAILED,
}
"""Who moves which post, without a review nor a sending."""


@pytest.mark.parametrize(("status", "role"), product(PostStatus, Role))
def test_tells_who_moves_which_post(status: PostStatus, role: Role) -> None:
    refusal = move_refusal(status=status, role=role, needs_review=False, is_being_sent=False)

    expected = (
        MoveRefusal.ROLE_NOT_ALLOWED if role is Role.VIEWER else MOVE_REFUSALS[(status, role)]
    )
    assert refusal is expected


@pytest.mark.parametrize("status", [PostStatus.DRAFT, PostStatus.CHANGES_REQUESTED])
def test_moves_the_unapproved_posts_of_an_editor_under_review(status: PostStatus) -> None:
    refusal = move_refusal(status=status, role=Role.EDITOR, needs_review=True, is_being_sent=False)

    assert refusal is None


@pytest.mark.parametrize(
    ("role", "is_being_sent", "expected"),
    [
        (Role.EDITOR, False, MoveRefusal.REVIEW_REQUIRED),
        (Role.EDITOR, True, MoveRefusal.BEING_SENT),
        (Role.ADMIN, True, MoveRefusal.BEING_SENT),
    ],
)
def test_keeps_a_scheduled_post_under_review_or_being_sent(
    role: Role, is_being_sent: bool, expected: MoveRefusal
) -> None:
    refusal = move_refusal(
        status=PostStatus.SCHEDULED,
        role=role,
        needs_review=role is Role.EDITOR,
        is_being_sent=is_being_sent,
    )

    assert refusal is expected
