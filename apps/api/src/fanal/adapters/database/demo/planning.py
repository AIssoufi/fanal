"""Dates and statuses of the demo posts, from the time of the seed.

Each post of the catalog has a slot: a week counted from the Monday of the week of the seed, a
weekday and a time of Paris. Seeded on Thursday 3 December 2026, the "today" of the mockups, the
demo shows their dates; seeded on another day, such as by the nightly reset of the demo, it keeps
their shape: a Saturday post stays on a Saturday, and the current week still holds today's posts.

A planned post is published once its time has passed, and scheduled before. The times of
creation, of the last change and of the approval follow from it, so that they never come after
the seed nor in the wrong order.
"""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

from fanal.adapters.database.demo.catalog import (
    DATE_PLACEHOLDER,
    DAYS_PER_WEEK,
    MEMBERS,
    POSTS,
    DemoMember,
    DemoPost,
    PostKind,
    Slot,
)
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import Network

DEMO_TIMEZONE = ZoneInfo("Europe/Paris")
"""Time zone of the slots, that of Maison Lumen and of the users by default."""

DRAFTING_TIME = timedelta(days=2)
"""Time between the creation of a post and its last change."""

APPROVAL_DELAY = timedelta(days=1)
"""Time between the creation of a post and its approval by an admin."""

SUBMISSION_DELAY = timedelta(hours=2)
"""Time between the creation of an approved post and its submission to the admins, before its
approval."""

LAST_TRY_DELAY = timedelta(minutes=21)
"""Time between the slot of a failed post and its last try: "5 tentatives entre 10 h 00 et
10 h 21" in the PublishFailed mockup."""

APPROVED_STATUSES = frozenset({PostStatus.SCHEDULED, PostStatus.PUBLISHED, PostStatus.FAILED})
"""Statuses that the post of a member who needs a review reaches only once approved."""

WEEKDAY_NAMES = ("lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche")
"""French names of the weekdays, from Monday."""

MONTH_NAMES = (
    "janvier",
    "février",
    "mars",
    "avril",
    "mai",
    "juin",
    "juillet",
    "août",
    "septembre",
    "octobre",
    "novembre",
    "décembre",
)
"""French names of the months, from January."""

FIRST_OF_THE_MONTH = "1er"
"""French writes the first day of a month as an ordinal: "mardi 1er décembre"."""


@dataclass(frozen=True, slots=True)
class PlannedTarget:
    """A demo post on one account, as of the seed."""

    network: Network
    status: TargetStatus
    published_at: datetime | None = None
    last_error: str | None = None


@dataclass(frozen=True, slots=True)
class PlannedPost:
    """A demo post as of the seed, with its dates in UTC."""

    key: str
    title: str
    body: str
    thread: tuple[str, ...]
    author: str
    status: PostStatus
    scheduled_at: datetime | None
    created_at: datetime
    updated_at: datetime
    approved_at: datetime | None
    """Time an admin approved it; none when it was not reviewed."""
    submitted_at: datetime | None
    """Time its author submitted it to the admins: its last change while it waits for a review,
    before its approval once approved; none when it went through no review."""
    targets: tuple[PlannedTarget, ...]


def require_time_zone(now: datetime) -> datetime:
    """Return `now` in UTC.

    Raises:
        ValueError: When `now` has no time zone, which would make its time ambiguous.
    """
    if now.tzinfo is None or now.utcoffset() is None:
        raise ValueError(f"The time of the seed needs a time zone: {now.isoformat()}.")
    return now.astimezone(UTC)


def slot_time(*, slot: Slot, now: datetime) -> datetime:
    """Return the time of a slot in UTC: its week counted from the Monday of the week of `now`,
    in Paris, then its weekday and its time of Paris, summer time included.

    Raises:
        ValueError: When `now` has no time zone.
    """
    today = require_time_zone(now).astimezone(DEMO_TIMEZONE).date()
    monday = today - timedelta(days=today.weekday())
    day = monday + timedelta(days=slot.week * DAYS_PER_WEEK + slot.weekday)
    return datetime.combine(day, slot.at, tzinfo=DEMO_TIMEZONE).astimezone(UTC)


def french_date(day: date) -> str:
    """Write a day as French does inside a sentence: "jeudi 17 décembre", "mardi 1er décembre"."""
    number = FIRST_OF_THE_MONTH if day.day == 1 else str(day.day)
    return f"{WEEKDAY_NAMES[day.weekday()]} {number} {MONTH_NAMES[day.month - 1]}"


def post_status(*, kind: PostKind, scheduled_at: datetime | None, now: datetime) -> PostStatus:
    """Return the status of a demo post at `now`: a planned post is published once its time has
    passed, and scheduled before.

    Raises:
        ValueError: When a planned post has no time.
    """
    if kind is PostKind.DRAFT:
        return PostStatus.DRAFT
    if kind is PostKind.SUBMITTED:
        return PostStatus.PENDING_REVIEW
    if kind is PostKind.FAILED:
        return PostStatus.FAILED
    if scheduled_at is None:
        raise ValueError("A planned post needs a time.")
    has_gone_out = scheduled_at <= now
    return PostStatus.PUBLISHED if has_gone_out else PostStatus.SCHEDULED


def plan_targets(
    *, post: DemoPost, status: PostStatus, scheduled_at: datetime | None
) -> tuple[PlannedTarget, ...]:
    """Return the targets of a post: published at its time once it is out, except on the
    networks that refused it; pending otherwise."""
    is_out = status in {PostStatus.PUBLISHED, PostStatus.FAILED}
    if not is_out:
        return tuple(
            PlannedTarget(network=network, status=TargetStatus.PENDING) for network in post.networks
        )
    errors = {refusal.network: refusal.error for refusal in post.refusals}
    return tuple(
        PlannedTarget(network=network, status=TargetStatus.FAILED, last_error=errors[network])
        if network in errors
        else PlannedTarget(
            network=network, status=TargetStatus.PUBLISHED, published_at=scheduled_at
        )
        for network in post.networks
    )


def last_change(
    *, post: DemoPost, status: PostStatus, scheduled_at: datetime | None, now: datetime
) -> datetime:
    """Return the time of the last change of a post: its publishing, its last try once failed,
    or `edited_ago` before the seed while it is not out."""
    if status is PostStatus.PUBLISHED and scheduled_at is not None:
        return scheduled_at
    if status is PostStatus.FAILED and scheduled_at is not None:
        return scheduled_at + LAST_TRY_DELAY
    return now - post.edited_ago


def plan_post(*, post: DemoPost, now: datetime, needs_review: bool) -> PlannedPost:
    """Return a demo post as of `now`.

    Args:
        post: Post of the catalog.
        now: Time of the seed, with a time zone.
        needs_review: Whether its author needs a review: an admin then approved the post before
            it was scheduled.

    Raises:
        ValueError: When `now` has no time zone.
    """
    now = require_time_zone(now)
    scheduled_at = None if post.slot is None else slot_time(slot=post.slot, now=now)
    status = post_status(kind=post.kind, scheduled_at=scheduled_at, now=now)
    updated_at = last_change(post=post, status=status, scheduled_at=scheduled_at, now=now)
    created_at = updated_at - DRAFTING_TIME
    was_approved = needs_review and status in APPROVED_STATUSES
    submitted_at = updated_at if status is PostStatus.PENDING_REVIEW else None
    if was_approved:
        submitted_at = created_at + SUBMISSION_DELAY
    texts = (post.body, *post.thread)
    if scheduled_at is not None:
        day = french_date(scheduled_at.astimezone(DEMO_TIMEZONE).date())
        texts = tuple(text.replace(DATE_PLACEHOLDER, day) for text in texts)
    return PlannedPost(
        key=post.key,
        title=post.title,
        body=texts[0],
        thread=texts[1:],
        author=post.author,
        status=status,
        scheduled_at=scheduled_at,
        created_at=created_at,
        updated_at=updated_at,
        approved_at=created_at + APPROVAL_DELAY if was_approved else None,
        submitted_at=submitted_at,
        targets=plan_targets(post=post, status=status, scheduled_at=scheduled_at),
    )


def plan_posts(
    *,
    now: datetime,
    posts: Iterable[DemoPost] = POSTS,
    members: Iterable[DemoMember] = MEMBERS,
) -> tuple[PlannedPost, ...]:
    """Return the posts of the demo as of `now`, in the order of the catalog.

    Raises:
        ValueError: When `now` has no time zone, or a post has an author who is not a member.
    """
    reviews: Mapping[str, bool] = {member.key: member.requires_review for member in members}
    planned = []
    for post in posts:
        if post.author not in reviews:
            raise ValueError(f"The author of {post.key!r} is not a member: {post.author!r}.")
        planned.append(plan_post(post=post, now=now, needs_review=reviews[post.author]))
    return tuple(planned)
