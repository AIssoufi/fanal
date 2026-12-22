"""Tests of the dates and statuses of the demo posts: the mockups on their day, the same shape
on any other."""

from collections import Counter
from datetime import UTC, date, datetime, time, timedelta, tzinfo
from zoneinfo import ZoneInfo

import pytest

from fanal.adapters.database.demo.catalog import (
    X_DUPLICATE_ERROR,
    DemoMember,
    DemoPost,
    PostKind,
    Slot,
)
from fanal.adapters.database.demo.planning import (
    LAST_TRY_DELAY,
    PlannedPost,
    french_date,
    plan_posts,
    post_status,
    slot_time,
)
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role

PARIS = ZoneInfo("Europe/Paris")
"""Time zone of the mockups."""

MOCKUP_DAY = datetime(2026, 12, 3, 8, 0, tzinfo=PARIS)
"""8 a.m. on Thursday 3 December 2026, the "today" of the mockups, before its first post."""

CALENDAR = [
    ("Coulisses de l’atelier", datetime(2026, 12, 1, 9, 30), PostStatus.PUBLISHED),
    ("Portrait de verrier", datetime(2026, 12, 3, 12, 0), PostStatus.SCHEDULED),
    ("Soufflage en direct", datetime(2026, 12, 3, 18, 0), PostStatus.SCHEDULED),
    ("Ouverture du week-end", datetime(2026, 12, 5, 10, 0), PostStatus.SCHEDULED),
    ("Fil\u00a0: 5 étapes du verre soufflé", datetime(2026, 12, 8, 9, 0), PostStatus.DRAFT),
    ("Nouvelles suspensions", datetime(2026, 12, 10, 9, 30), PostStatus.PENDING_REVIEW),
    ("Montage d’une suspension", datetime(2026, 12, 12, 14, 0), PostStatus.PENDING_REVIEW),
    ("Idées cadeaux de Noël", datetime(2026, 12, 15, 11, 0), PostStatus.SCHEDULED),
    ("Live depuis l’atelier", datetime(2026, 12, 17, 17, 30), PostStatus.DRAFT),
    ("Dernier week-end avant Noël", datetime(2026, 12, 19, 10, 0), PostStatus.SCHEDULED),
    ("Horaires des fêtes", datetime(2026, 12, 23, 9, 0), PostStatus.SCHEDULED),
    ("Bonne année 2027", datetime(2026, 12, 31, 16, 0), PostStatus.DRAFT),
]
"""Posts of the Calendar mockup, at their time of Paris. The calendar shows "Nouvelles
suspensions" and "Montage d’une suspension" as scheduled; the Dashboard and the Review mockups
show that they wait for a review."""

PUBLISHED_IN_30_DAYS = {
    Network.FACEBOOK: 12,
    Network.LINKEDIN: 9,
    Network.X: 10,
    Network.YOUTUBE: 2,
    Network.TIKTOK: 5,
}
"""Published targets per network over the 30 days of the Stats mockup."""

PUBLISHED_IN_7_DAYS = 9
"""Published targets over the 7 days of the Stats mockup."""

DRAFTS_BY_LAST_CHANGE = [
    ("Fil\u00a0: 5 étapes du verre soufflé", timedelta(hours=2)),
    ("Live depuis l’atelier", timedelta(days=1)),
    ("Témoignage client\u00a0: la suspension Opaline", timedelta(days=3)),
    ("Bonne année 2027", timedelta(days=5)),
]
"""Drafts of the Drafts mockup, "Modifiés récemment" first: "il y a 2 h", "hier", "il y a
3 jours", "il y a 5 jours"."""

SAMPLE_START = datetime(2026, 11, 23, 0, 0, tzinfo=PARIS)
SAMPLE_STEP = timedelta(hours=5, minutes=17)
SAMPLE_COUNT = 300
"""Times of the seed that the check of consistency tries: every 5 h 17 min over about two months
from Monday 23 November 2026, which falls on every hour of every weekday."""

SUMMER_TIME_DAY = datetime(2027, 3, 29, 8, 0, tzinfo=PARIS)
"""Monday after the change to summer time of Sunday 28 March 2027."""


def by_title(now: datetime) -> dict[str, PlannedPost]:
    """Return the posts of the demo as of `now`, by title."""
    return {post.title: post for post in plan_posts(now=now)}


def in_paris(moment: datetime | None) -> datetime | None:
    """Return a time as the clock of Paris shows it, without its time zone."""
    return None if moment is None else moment.astimezone(PARIS).replace(tzinfo=None)


def start_of_last_days(count: int) -> datetime:
    """Return the start of the first of the last `count` days of the mockups, today included:
    the bars of the Stats mockup go from "ven." to "jeu." over 7 days."""
    first_day = MOCKUP_DAY.date() - timedelta(days=count - 1)
    return datetime.combine(first_day, time(0, 0), tzinfo=PARIS)


def published_targets(*, posts: tuple[PlannedPost, ...], since: datetime) -> Counter[Network]:
    """Count the targets published since a time, per network."""
    return Counter(
        target.network
        for post in posts
        for target in post.targets
        if target.published_at is not None and target.published_at > since
    )


@pytest.mark.parametrize(("title", "at", "status"), CALENDAR)
def test_places_the_posts_of_the_calendar_mockup(
    title: str, at: datetime, status: PostStatus
) -> None:
    post = by_title(MOCKUP_DAY)[title]

    assert in_paris(post.scheduled_at) == at
    assert post.status is status


def test_keeps_a_draft_without_a_date() -> None:
    post = by_title(MOCKUP_DAY)["Témoignage client\u00a0: la suspension Opaline"]

    assert post.status is PostStatus.DRAFT
    assert post.scheduled_at is None


def test_counts_the_posts_of_the_dashboard_mockup() -> None:
    posts = plan_posts(now=MOCKUP_DAY)
    statuses = Counter(post.status for post in posts)
    dated_drafts = [p for p in posts if p.status is PostStatus.DRAFT and p.scheduled_at]

    assert len(posts) == 30
    assert statuses[PostStatus.DRAFT] == 4
    assert len(dated_drafts) == 3
    assert statuses[PostStatus.PENDING_REVIEW] == 2
    assert statuses[PostStatus.FAILED] == 1


def test_publishes_the_targets_of_the_stats_mockup() -> None:
    posts = plan_posts(now=MOCKUP_DAY)

    last_30_days = published_targets(posts=posts, since=start_of_last_days(30))
    last_7_days = published_targets(posts=posts, since=start_of_last_days(7))

    assert last_30_days == PUBLISHED_IN_30_DAYS
    assert last_30_days.total() == 38
    assert last_7_days.total() == PUBLISHED_IN_7_DAYS


@pytest.mark.parametrize(
    ("title", "network", "at"),
    [
        ("Coulisses de l’atelier", Network.LINKEDIN, datetime(2026, 12, 1, 9, 30)),
        ("Soufflage d’une suspension", Network.TIKTOK, datetime(2026, 11, 24, 18, 0)),
        ("Ouverture du samedi", Network.FACEBOOK, datetime(2026, 11, 28, 10, 0)),
    ],
)
def test_publishes_the_top_posts_of_the_stats_mockup(
    title: str, network: Network, at: datetime
) -> None:
    targets = {target.network: target for target in by_title(MOCKUP_DAY)[title].targets}

    assert targets[network].status is TargetStatus.PUBLISHED
    assert in_paris(targets[network].published_at) == at


def test_fails_on_x_as_the_publish_failed_mockup() -> None:
    post = by_title(MOCKUP_DAY)["Ouverture du samedi"]
    targets = {target.network: target for target in post.targets}

    assert post.status is PostStatus.FAILED
    assert targets[Network.X].status is TargetStatus.FAILED
    assert targets[Network.X].last_error == X_DUPLICATE_ERROR
    assert targets[Network.X].published_at is None
    assert in_paris(post.updated_at) == datetime(2026, 11, 28, 10, 21)
    assert post.updated_at - LAST_TRY_DELAY == post.scheduled_at


def test_orders_the_drafts_as_the_drafts_mockup() -> None:
    drafts = sorted(
        (post for post in plan_posts(now=MOCKUP_DAY) if post.status is PostStatus.DRAFT),
        key=lambda post: post.updated_at,
        reverse=True,
    )

    assert [(post.title, MOCKUP_DAY - post.updated_at) for post in drafts] == (
        DRAFTS_BY_LAST_CHANGE
    )


def test_writes_the_thread_of_the_thread_mockup() -> None:
    post = by_title(MOCKUP_DAY)["Fil\u00a0: 5 étapes du verre soufflé"]

    assert post.body.startswith("Comment naît une suspension en verre soufflé\u00a0?")
    assert len(post.thread) == 2
    assert post.thread[0].startswith("Le verrier cueille le verre en fusion à 1 100 °C")


def test_writes_the_day_of_the_post_in_its_text() -> None:
    post = by_title(MOCKUP_DAY)["Live depuis l’atelier"]

    assert post.body.startswith("Rendez-vous jeudi 17 décembre à 17 h 30 pour suivre en direct")


def test_has_the_posts_of_a_member_who_needs_a_review_approved() -> None:
    posts = plan_posts(now=MOCKUP_DAY)
    approved = {post.title for post in posts if post.approved_at is not None}
    out_of_drafts_by_hugo = {
        post.title
        for post in posts
        if post.author == "hugo"
        and post.status in {PostStatus.SCHEDULED, PostStatus.PUBLISHED, PostStatus.FAILED}
    }

    assert approved == out_of_drafts_by_hugo
    assert "Nouvelles suspensions" not in approved


@pytest.mark.parametrize(
    ("hour", "minute", "status"),
    [(11, 59, PostStatus.SCHEDULED), (12, 0, PostStatus.PUBLISHED), (13, 0, PostStatus.PUBLISHED)],
)
def test_publishes_a_planned_post_once_its_time_has_passed(
    hour: int, minute: int, status: PostStatus
) -> None:
    now = MOCKUP_DAY.replace(hour=hour, minute=minute)
    post = by_title(now)["Portrait de verrier"]

    is_published = status is PostStatus.PUBLISHED
    target_status = TargetStatus.PUBLISHED if is_published else TargetStatus.PENDING

    assert post.status is status
    assert [target.status for target in post.targets] == [target_status]


@pytest.mark.parametrize(
    ("now", "portrait_at", "status"),
    [
        # The last minute of the week of the mockups: same dates, the post of Thursday is out.
        (
            datetime(2026, 12, 6, 23, 59, tzinfo=PARIS),
            datetime(2026, 12, 3, 12, 0),
            PostStatus.PUBLISHED,
        ),
        # The next Monday starts the next week: every post moves 7 days on.
        (
            datetime(2026, 12, 7, 0, 0, tzinfo=PARIS),
            datetime(2026, 12, 10, 12, 0),
            PostStatus.SCHEDULED,
        ),
        # Monday 0:30 in Paris is still Sunday in UTC: the week follows Paris.
        (
            datetime(2026, 12, 6, 23, 30, tzinfo=UTC),
            datetime(2026, 12, 10, 12, 0),
            PostStatus.SCHEDULED,
        ),
        # A month later, the post keeps its weekday.
        (
            datetime(2027, 1, 14, 15, 0, tzinfo=PARIS),
            datetime(2027, 1, 14, 12, 0),
            PostStatus.PUBLISHED,
        ),
    ],
)
def test_counts_the_weeks_from_the_monday_of_the_seed(
    now: datetime, portrait_at: datetime, status: PostStatus
) -> None:
    post = by_title(now)["Portrait de verrier"]

    assert in_paris(post.scheduled_at) == portrait_at
    assert post.status is status


@pytest.mark.parametrize(
    "now",
    [
        MOCKUP_DAY.astimezone(UTC),
        MOCKUP_DAY.astimezone(ZoneInfo("America/New_York")),
        MOCKUP_DAY.astimezone(ZoneInfo("Pacific/Kiritimati")),
    ],
)
def test_plans_the_same_posts_whatever_the_time_zone_of_the_seed(now: datetime) -> None:
    assert plan_posts(now=now) == plan_posts(now=MOCKUP_DAY)


def test_keeps_the_times_of_paris_across_summer_time() -> None:
    posts = by_title(SUMMER_TIME_DAY)
    before = posts["Entretenir sa lampe en verre"].scheduled_at
    after = posts["Coulisses de l’atelier"].scheduled_at

    assert in_paris(before) == datetime(2027, 3, 22, 12, 0)
    assert in_paris(after) == datetime(2027, 3, 30, 9, 30)
    assert before is not None
    assert after is not None
    assert before.astimezone(PARIS).utcoffset() == timedelta(hours=1)
    assert after.astimezone(PARIS).utcoffset() == timedelta(hours=2)


class UnknownOffset(tzinfo):
    """Time zone that does not know its offset to UTC, which leaves a time as naive."""

    def utcoffset(self, moment: datetime | None) -> timedelta | None:
        return None

    def dst(self, moment: datetime | None) -> timedelta | None:
        return None

    def tzname(self, moment: datetime | None) -> str | None:
        return None


@pytest.mark.parametrize(
    "now",
    [datetime(2026, 12, 3, 8, 0), datetime(2026, 12, 3, 8, 0, tzinfo=UnknownOffset())],
    ids=["naive", "unknown-offset"],
)
def test_refuses_a_time_without_a_time_zone(now: datetime) -> None:
    with pytest.raises(ValueError, match="needs a time zone"):
        plan_posts(now=now)


def test_refuses_the_post_of_an_author_who_is_not_a_member() -> None:
    post = DemoPost(
        key="stranger",
        title="Inconnu",
        body="Texte",
        author="lea",
        networks=(Network.FACEBOOK,),
        kind=PostKind.DRAFT,
    )
    members = [DemoMember(key="camille", name="Camille", email="c@example.com", role=Role.ADMIN)]

    with pytest.raises(ValueError, match="not a member: 'lea'"):
        plan_posts(now=MOCKUP_DAY, posts=[post], members=members)


def test_plans_nothing_without_posts() -> None:
    assert plan_posts(now=MOCKUP_DAY, posts=[]) == ()


def test_refuses_to_place_a_planned_post_without_a_time() -> None:
    with pytest.raises(ValueError, match="needs a time"):
        post_status(kind=PostKind.PLANNED, scheduled_at=None, now=MOCKUP_DAY)


@pytest.mark.parametrize(
    ("week", "weekday", "at"),
    [
        (-1, 6, datetime(2026, 11, 29, 9, 0)),
        (0, 0, datetime(2026, 11, 30, 9, 0)),
        (5, 3, datetime(2027, 1, 7, 9, 0)),
    ],
)
def test_places_a_slot_from_the_monday_of_the_week(week: int, weekday: int, at: datetime) -> None:
    slot = Slot(week=week, weekday=weekday, at=time(9, 0))

    assert in_paris(slot_time(slot=slot, now=MOCKUP_DAY)) == at


@pytest.mark.parametrize(
    ("day", "text"),
    [
        (date(2026, 12, 1), "mardi 1er décembre"),
        (date(2026, 12, 17), "jeudi 17 décembre"),
        (date(2026, 8, 1), "samedi 1er août"),
        (date(2027, 1, 31), "dimanche 31 janvier"),
        (date(2028, 2, 29), "mardi 29 février"),
    ],
)
def test_writes_a_day_in_french(day: date, text: str) -> None:
    assert french_date(day) == text


def check_consistency(now: datetime) -> None:
    """Check that the demo as of `now` could have happened: nothing after the seed, posts out
    only once their time has passed, targets that follow their post."""
    for post in plan_posts(now=now):
        where = f"{post.key} as of {now.isoformat()}"
        assert post.created_at < post.updated_at <= now, where
        if post.approved_at is not None:
            assert post.created_at < post.approved_at < post.updated_at, where
            assert post.submitted_at is not None, where
            assert post.created_at < post.submitted_at < post.approved_at, where
        if post.status is PostStatus.PENDING_REVIEW:
            assert post.submitted_at == post.updated_at, where
        was_reviewed = post.approved_at is not None or post.status is PostStatus.PENDING_REVIEW
        assert (post.submitted_at is not None) is was_reviewed, where
        is_out = post.status in {PostStatus.PUBLISHED, PostStatus.FAILED}
        is_planned = post.status in {PostStatus.SCHEDULED, PostStatus.PENDING_REVIEW}
        if is_out or is_planned:
            assert post.scheduled_at is not None, where
            assert (post.scheduled_at <= now) is is_out, where
        target_statuses = {target.status for target in post.targets}
        if post.status is PostStatus.PUBLISHED:
            assert target_statuses == {TargetStatus.PUBLISHED}, where
        elif not is_out:
            assert target_statuses == {TargetStatus.PENDING}, where


def test_keeps_the_demo_consistent_at_any_time() -> None:
    for index in range(SAMPLE_COUNT):
        check_consistency(SAMPLE_START + index * SAMPLE_STEP)


@pytest.mark.parametrize("hours", [0, 2.5, 23.99])
def test_keeps_the_demo_consistent_around_summer_time(hours: float) -> None:
    check_consistency(datetime(2027, 3, 28, tzinfo=PARIS) + timedelta(hours=hours))
