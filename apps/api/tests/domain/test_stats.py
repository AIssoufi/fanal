"""Tests of the days and the posts that the daily collection of the figures covers."""

import uuid
from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from fanal.domain.social_accounts import Network
from fanal.domain.stats import (
    STATS_WINDOW_DAYS,
    CollectionWindow,
    DailyFigures,
    DayRange,
    Granularity,
    NetworkFigures,
    RankedTarget,
    StatsPeriod,
    TargetDay,
    add_up,
    age_in_days,
    collection_window,
    figures_by_network,
    interactions_by_range,
    period_days,
    previous_day,
    rank_targets,
    split_days,
    start_of,
)

PARIS = ZoneInfo("Europe/Paris")


@pytest.mark.parametrize(
    ("now", "day"),
    [
        (datetime(2026, 12, 5, 6, 0, tzinfo=UTC), date(2026, 12, 4)),
        (datetime(2026, 12, 5, 0, 0, tzinfo=UTC), date(2026, 12, 4)),
        (datetime(2026, 12, 4, 23, 59, tzinfo=UTC), date(2026, 12, 3)),
        (datetime(2026, 12, 5, 0, 30, tzinfo=PARIS), date(2026, 12, 3)),
        (datetime(2027, 1, 1, 6, 0, tzinfo=UTC), date(2026, 12, 31)),
    ],
)
def test_collects_the_day_before_in_utc(now: datetime, day: date) -> None:
    assert previous_day(now) == day


def test_refuses_a_time_without_a_time_zone() -> None:
    with pytest.raises(ValueError, match="time zone"):
        previous_day(datetime(2026, 12, 5, 6, 0))
    with pytest.raises(ValueError, match="time zone"):
        age_in_days(published_at=datetime(2026, 12, 5), day=date(2026, 12, 5))


def test_starts_a_day_at_midnight_in_utc() -> None:
    assert start_of(date(2026, 12, 4)) == datetime(2026, 12, 4, tzinfo=UTC)


def test_covers_the_posts_published_in_the_90_days_up_to_the_day() -> None:
    window = collection_window(date(2026, 12, 4))

    assert window == CollectionWindow(
        since=datetime(2026, 9, 6, tzinfo=UTC), until=datetime(2026, 12, 5, tzinfo=UTC)
    )
    assert (window.until - window.since) == timedelta(days=STATS_WINDOW_DAYS)


@pytest.mark.parametrize(
    ("published_at", "day", "age"),
    [
        (datetime(2026, 12, 1, 10, 0, tzinfo=UTC), date(2026, 12, 1), 0),
        (datetime(2026, 12, 1, 23, 59, tzinfo=UTC), date(2026, 12, 2), 1),
        (datetime(2026, 12, 1, 10, 0, tzinfo=UTC), date(2026, 12, 4), 3),
        (datetime(2026, 12, 1, 10, 0, tzinfo=UTC), date(2026, 11, 30), -1),
        (datetime(2026, 12, 2, 0, 30, tzinfo=PARIS), date(2026, 12, 1), 0),
    ],
)
def test_counts_the_days_since_the_publication_in_utc(
    published_at: datetime, day: date, age: int
) -> None:
    assert age_in_days(published_at=published_at, day=day) == age


LAST_DAY = date(2026, 12, 2)
"""Last day collected on the "today" of the mockups, Thursday, December 3."""

FIRST, SECOND, THIRD, FOURTH = (uuid.UUID(int=n) for n in range(1, 5))


def figures_on(
    target_id: uuid.UUID,
    day: date,
    impressions: int,
    interactions: int,
    network: Network = Network.X,
) -> TargetDay:
    """Return the figures of a target on a day."""
    return TargetDay(
        target_id=target_id,
        network=network,
        day=day,
        figures=DailyFigures(impressions=impressions, interactions=interactions),
    )


@pytest.mark.parametrize(
    ("period", "start"),
    [
        (StatsPeriod.WEEK, date(2026, 11, 26)),
        (StatsPeriod.MONTH, date(2026, 11, 3)),
        (StatsPeriod.QUARTER, date(2026, 9, 4)),
    ],
)
def test_ends_a_period_on_the_last_day(period: StatsPeriod, start: date) -> None:
    assert period_days(period=period, last_day=LAST_DAY) == DayRange(start=start, end=LAST_DAY)


def test_tells_whether_a_range_holds_a_day() -> None:
    days = DayRange(start=date(2026, 11, 30), end=LAST_DAY)

    assert [days.holds(date(2026, 11, day)) for day in (29, 30)] == [False, True]
    assert [days.holds(date(2026, 12, day)) for day in (2, 3)] == [True, False]


def test_cuts_seven_days_into_days() -> None:
    days = split_days(days=DayRange(date(2026, 11, 26), LAST_DAY), granularity=Granularity.DAY)

    assert [bar.start for bar in days] == [date(2026, 11, 26) + timedelta(days=n) for n in range(7)]
    assert all(bar.start == bar.end for bar in days)


def test_cuts_thirty_days_into_weeks_from_monday() -> None:
    weeks = split_days(days=DayRange(date(2026, 11, 3), LAST_DAY), granularity=Granularity.WEEK)

    assert weeks == [
        DayRange(date(2026, 11, 3), date(2026, 11, 8)),
        DayRange(date(2026, 11, 9), date(2026, 11, 15)),
        DayRange(date(2026, 11, 16), date(2026, 11, 22)),
        DayRange(date(2026, 11, 23), date(2026, 11, 29)),
        DayRange(date(2026, 11, 30), LAST_DAY),
    ]


def test_cuts_a_range_of_whole_weeks_and_of_one_day() -> None:
    monday, sunday = date(2026, 11, 30), date(2026, 12, 13)

    assert split_days(days=DayRange(monday, sunday), granularity=Granularity.WEEK) == [
        DayRange(monday, date(2026, 12, 6)),
        DayRange(date(2026, 12, 7), sunday),
    ]
    assert split_days(days=DayRange(sunday, sunday), granularity=Granularity.WEEK) == [
        DayRange(sunday, sunday)
    ]


@pytest.mark.parametrize("granularity", list(Granularity))
def test_cuts_an_empty_range_into_nothing(granularity: Granularity) -> None:
    assert split_days(days=DayRange(LAST_DAY, date(2026, 12, 1)), granularity=granularity) == []


def test_adds_up_figures() -> None:
    assert add_up([DailyFigures(100, 4), DailyFigures(50, 1)]) == DailyFigures(150, 5)
    assert add_up([]) == DailyFigures(0, 0)


def test_adds_up_the_interactions_of_each_range() -> None:
    ranges = [DayRange(date(2026, 11, 30), date(2026, 12, 1)), DayRange(LAST_DAY, LAST_DAY)]
    target_days = [
        figures_on(FIRST, date(2026, 11, 30), 100, 4),
        figures_on(SECOND, date(2026, 12, 1), 50, 3),
        figures_on(FIRST, LAST_DAY, 20, 2),
        figures_on(FIRST, date(2026, 11, 29), 500, 40),
    ]

    assert interactions_by_range(target_days=target_days, ranges=ranges) == [7, 2]
    assert interactions_by_range(target_days=[], ranges=ranges) == [0, 0]
    assert interactions_by_range(target_days=target_days, ranges=[]) == []


def test_ranks_the_targets_by_interactions_then_impressions_then_id() -> None:
    target_days = [
        figures_on(FIRST, LAST_DAY, 100, 5),
        figures_on(SECOND, LAST_DAY, 100, 3),
        figures_on(SECOND, date(2026, 12, 1), 100, 3),
        figures_on(FOURTH, LAST_DAY, 300, 6),
        figures_on(THIRD, LAST_DAY, 300, 6),
    ]

    assert rank_targets(target_days) == [
        RankedTarget(target_id=THIRD, interactions=6),
        RankedTarget(target_id=FOURTH, interactions=6),
        RankedTarget(target_id=SECOND, interactions=6),
    ]
    assert rank_targets(target_days, limit=1) == [RankedTarget(target_id=THIRD, interactions=6)]
    assert rank_targets([]) == []


def test_adds_up_the_figures_of_each_network_in_their_order() -> None:
    rows = figures_by_network(
        networks=[Network.X, Network.FACEBOOK, Network.FACEBOOK],
        published=[Network.X, Network.X, Network.TIKTOK],
        target_days=[
            figures_on(FIRST, LAST_DAY, 100, 4, network=Network.X),
            figures_on(SECOND, LAST_DAY, 50, 1, network=Network.X),
            figures_on(THIRD, LAST_DAY, 30, 3, network=Network.YOUTUBE),
        ],
    )

    assert rows == [
        NetworkFigures(network=Network.FACEBOOK, posts=0, figures=DailyFigures(0, 0)),
        NetworkFigures(network=Network.YOUTUBE, posts=0, figures=DailyFigures(30, 3)),
        NetworkFigures(network=Network.TIKTOK, posts=1, figures=DailyFigures(0, 0)),
        NetworkFigures(network=Network.X, posts=2, figures=DailyFigures(150, 5)),
    ]


def test_lists_no_network_without_accounts_posts_or_figures() -> None:
    assert figures_by_network(networks=[], published=[], target_days=[]) == []
