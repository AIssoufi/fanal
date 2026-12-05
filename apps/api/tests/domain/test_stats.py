"""Tests of the days and the posts that the daily collection of the figures covers."""

from datetime import UTC, date, datetime, timedelta
from zoneinfo import ZoneInfo

import pytest

from fanal.domain.stats import (
    STATS_WINDOW_DAYS,
    CollectionWindow,
    age_in_days,
    collection_window,
    previous_day,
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
