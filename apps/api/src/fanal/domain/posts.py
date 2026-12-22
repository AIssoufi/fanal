"""Posts: their statuses, and the actions that move a post from one status to the next.

A post starts as a draft. An editor who needs a review submits it; an admin approves it, which
schedules it, or asks for changes. A scheduled post goes back to the drafts when its team cancels
it, is published by the dispatcher, or fails after its last try. A failed post is sent again as
it is, or goes back to the drafts to be changed. A published post is final; one that repeats each
day is scheduled again for the next day.
"""

from collections.abc import Collection, Iterable
from datetime import UTC, datetime, timedelta, tzinfo
from enum import StrEnum
from itertools import count

from fanal.domain.workspaces import Role, can_review_posts, can_write_posts

TITLE_MAX_LENGTH = 120
"""Longest title of a post, as the lists and the calendar show it."""

BODY_MAX_LENGTH = 63_206
"""Longest text of a post: the longest that a network takes, Facebook's. The limit of each
network applies when the post is scheduled (T10)."""

THREAD_MAX_COUNT = 24
"""Most next messages of a thread, after the text of the post: 25 messages in all."""


class PostStatus(StrEnum):
    """Status of a post, as stored and as the API returns it."""

    DRAFT = "draft"
    PENDING_REVIEW = "pending_review"
    CHANGES_REQUESTED = "changes_requested"
    SCHEDULED = "scheduled"
    PUBLISHED = "published"
    FAILED = "failed"


class PostAction(StrEnum):
    """What happens to a post, through a user or the dispatcher."""

    SUBMIT = "submit"
    """An editor who needs a review sends the post to the admins."""
    APPROVE = "approve"
    """An admin accepts a submitted post, which is then scheduled."""
    REQUEST_CHANGES = "request_changes"
    """An admin sends a submitted post back to its author, with a comment."""
    SCHEDULE = "schedule"
    """The post goes out at its date, or now."""
    UNSCHEDULE = "unschedule"
    """A scheduled post goes back to the drafts, or a failed one to be changed, such as its text
    for the network that refused it."""
    PUBLISH = "publish"
    """The dispatcher has published the post on every target."""
    FAIL = "fail"
    """The dispatcher gave up after the last try."""
    RETRY = "retry"
    """A user sends a failed post again."""


TRANSITIONS: dict[PostStatus, dict[PostAction, PostStatus]] = {
    PostStatus.DRAFT: {
        PostAction.SUBMIT: PostStatus.PENDING_REVIEW,
        PostAction.SCHEDULE: PostStatus.SCHEDULED,
    },
    PostStatus.PENDING_REVIEW: {
        PostAction.APPROVE: PostStatus.SCHEDULED,
        PostAction.REQUEST_CHANGES: PostStatus.CHANGES_REQUESTED,
    },
    PostStatus.CHANGES_REQUESTED: {
        PostAction.SUBMIT: PostStatus.PENDING_REVIEW,
    },
    PostStatus.SCHEDULED: {
        PostAction.UNSCHEDULE: PostStatus.DRAFT,
        PostAction.PUBLISH: PostStatus.PUBLISHED,
        PostAction.FAIL: PostStatus.FAILED,
    },
    PostStatus.FAILED: {
        PostAction.RETRY: PostStatus.SCHEDULED,
        PostAction.UNSCHEDULE: PostStatus.DRAFT,
    },
    PostStatus.PUBLISHED: {},
}
"""Status that each action leads to, from each status. An action missing here is refused."""


class PostTransitionError(ValueError):
    """An action that the status of the post does not allow, such as publishing a draft."""

    def __init__(self, status: PostStatus, action: PostAction) -> None:
        super().__init__(f"A {status.value} post cannot {action.value}.")
        self.status = status
        self.action = action


def allowed_actions(status: PostStatus) -> frozenset[PostAction]:
    """Return the actions that a post in this status allows: none once it is published."""
    return frozenset(TRANSITIONS[status])


def next_status(status: PostStatus, action: PostAction) -> PostStatus:
    """Return the status of a post after an action.

    Raises:
        PostTransitionError: When the status does not allow the action.
    """
    target = TRANSITIONS[status].get(action)
    if target is None:
        raise PostTransitionError(status, action)
    return target


EDITABLE_STATUSES = frozenset({PostStatus.DRAFT, PostStatus.CHANGES_REQUESTED})
"""Statuses of the posts that their team may still change or delete: the drafts, and the posts
sent back by a review. A submitted, scheduled or published post must leave its status first."""


def is_editable(status: PostStatus) -> bool:
    """Return whether a post in this status may still be changed or deleted."""
    return status in EDITABLE_STATUSES


class MoveRefusal(StrEnum):
    """Why a member cannot move a post to another date."""

    ROLE_NOT_ALLOWED = "role_not_allowed"
    """They are a viewer, who changes nothing."""
    ADMIN_ONLY = "admin_only"
    """The post waits for a review: only an admin moves it."""
    REVIEW_REQUIRED = "review_required"
    """Their posts go through a review, and the approval of this one covers its date."""
    PUBLISHED = "published"
    BEING_SENT = "being_sent"
    """The post reached its date, or the queue started to send it."""
    FAILED = "failed"
    """The failure screen handles it: it is sent again, or goes back to the drafts."""


def move_refusal(
    *, status: PostStatus, role: Role, needs_review: bool, is_being_sent: bool
) -> MoveRefusal | None:
    """Return why a member cannot move a post to another date, or none when they can.

    The rules of the calendar live here only: the operation applies them, and each post tells
    the web app their answer.

    Args:
        status: Status of the post.
        role: Role of the member.
        needs_review: Whether the post of this member goes through a review.
        is_being_sent: Whether a scheduled post reached its date, or started to go out.
    """
    if not can_write_posts(role):
        return MoveRefusal.ROLE_NOT_ALLOWED
    match status:
        case PostStatus.DRAFT | PostStatus.CHANGES_REQUESTED:
            return None
        case PostStatus.PENDING_REVIEW:
            return None if can_review_posts(role) else MoveRefusal.ADMIN_ONLY
        case PostStatus.SCHEDULED:
            if is_being_sent:
                return MoveRefusal.BEING_SENT
            return MoveRefusal.REVIEW_REQUIRED if needs_review else None
        case PostStatus.PUBLISHED:
            return MoveRefusal.PUBLISHED
        case PostStatus.FAILED:
            return MoveRefusal.FAILED


def normalize_title(title: str | None) -> str | None:
    """Return a title as stored: without its surrounding blanks, and none when nothing is left.

    Example:
        `normalize_title("  Live depuis l’atelier ")` gives `"Live depuis l’atelier"`, and
        `normalize_title("   ")` gives none.
    """
    if title is None:
        return None
    stripped = title.strip()
    return stripped or None


def normalize_thread(thread: Iterable[str]) -> tuple[str, ...]:
    """Return the next messages of a thread as stored: in their order, each as written, without
    the blank ones, which no network publishes.

    Example:
        `normalize_thread(["Étape 2", "  ", "Étape 3"])` gives `("Étape 2", "Étape 3")`, and
        `normalize_thread([])` gives an empty thread: a single post.
    """
    return tuple(message for message in thread if message.strip() != "")


class PostSort(StrEnum):
    """Order of a list of posts."""

    UPDATED = "updated"
    """The last changed first."""
    SCHEDULED = "scheduled"
    """The earliest planned date first, the posts without a date last."""


class TargetStatus(StrEnum):
    """Status of a post on one social account."""

    PENDING = "pending"
    PUBLISHED = "published"
    FAILED = "failed"


def settled_action(statuses: Collection[TargetStatus]) -> PostAction | None:
    """Return what the dispatcher does to a scheduled post once the statuses of its targets are
    known: publish it when every target is published, fail it when every target is settled and
    one failed, nothing while a target is still pending or when the post has none.

    Example:
        `settled_action([TargetStatus.PUBLISHED, TargetStatus.FAILED])` gives `PostAction.FAIL`:
        the post failed on one network, as the PublishFailed mockup shows it.
    """
    is_settled = bool(statuses) and TargetStatus.PENDING not in statuses
    if not is_settled:
        return None
    if all(status is TargetStatus.PUBLISHED for status in statuses):
        return PostAction.PUBLISH
    return PostAction.FAIL


class ReviewDecision(StrEnum):
    """Decision of an admin on a submitted post."""

    APPROVED = "approved"
    CHANGES_REQUESTED = "changes_requested"


DECISION_STATUSES: dict[ReviewDecision, PostStatus] = {
    ReviewDecision.APPROVED: PostStatus.SCHEDULED,
    ReviewDecision.CHANGES_REQUESTED: PostStatus.CHANGES_REQUESTED,
}
"""Status that each decision of a review gives the post."""


def can_cancel_decision(
    *,
    decision: ReviewDecision,
    decided_at: datetime,
    status: PostStatus,
    changed_at: datetime,
    scheduled_at: datetime | None,
    now: datetime,
) -> bool:
    """Return whether the last decision of a review may still be cancelled, which puts the post
    back among those to review.

    The post must be as the decision left it: in the status that it gave, changed at the time of
    the decision and never since, neither unscheduled, nor scheduled again, nor changed by its
    author, nor submitted again. An approved post must not have reached its date, so that it has
    not started to go out.

    Args:
        decision: The last decision of the post.
        decided_at: When the admin took it.
        status: Status of the post now.
        changed_at: Last change of the post, its status included.
        scheduled_at: Planned date of the post, none without one.
        now: Time of the cancellation.
    """
    is_as_decided = status == DECISION_STATUSES[decision] and changed_at == decided_at
    if not is_as_decided:
        return False
    if decision is not ReviewDecision.APPROVED:
        return True
    is_date_ahead = scheduled_at is not None and scheduled_at > now
    return is_date_ahead


REVIEW_COMMENT_MAX_LENGTH = 2_000
"""Longest comment of an admin who asks for changes, a few paragraphs."""


def normalize_review_comment(comment: str) -> str | None:
    """Return the comment of a review as stored: without its surrounding blanks, and none when
    nothing is left, which a request of changes refuses.

    Example:
        `normalize_review_comment(" Ajoutez le prix. ")` gives `"Ajoutez le prix."`, and
        `normalize_review_comment("  ")` gives none.
    """
    return comment.strip() or None


class PostEventKind(StrEnum):
    """What happened to a post, as its history tells it."""

    CREATED = "created"
    """A member wrote the draft."""
    SUBMITTED = "submitted"
    """An editor who needs a review sent the post to the admins."""
    APPROVED = "approved"
    """An admin accepted the post, which was then scheduled."""
    CHANGES_REQUESTED = "changes_requested"
    """An admin sent the post back to its author, with a comment."""


class RepeatRule(StrEnum):
    """How a scheduled post repeats."""

    DAILY = "daily"


ONE_DAY = timedelta(days=1)
"""Step of a daily post, added to its time of the day in its time zone."""


def next_daily_date(*, scheduled_at: datetime, now: datetime, time_zone: tzinfo) -> datetime:
    """Return the date of the next post of a daily post, in UTC: the same time of the day in its
    time zone, on the first day after `scheduled_at` that falls after `now`.

    The time of the day stays across the changes of daylight saving time: 10 a.m. in Paris stays
    10 a.m. in summer. A post published late, or a dispatcher stopped for days, skips the days
    gone rather than publishing them all at once. A time that a change skips, such as 2:30 a.m.
    on the last Sunday of March in Paris, comes an hour later that day.
    """
    local = scheduled_at.astimezone(time_zone)
    days_gone = (now.astimezone(time_zone).date() - local.date()).days
    for days in count(max(1, days_gone)):
        # Adding days to a local date keeps its time of the day; its offset follows the day.
        candidate = (local + days * ONE_DAY).astimezone(UTC)
        if candidate > now:
            return candidate
    raise AssertionError("unreachable: the days count without end")
