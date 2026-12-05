"""Daily figures of the published posts: which day the daily task collects, and for which posts."""

from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta

STATS_WINDOW_DAYS = 90
"""Days that the statistics cover at most (« 3 mois »): a post published earlier is no longer
followed."""

ONE_DAY = timedelta(days=1)
"""Step between two days of figures."""


@dataclass(frozen=True)
class DailyFigures:
    """What the readers of a post did on one day, as its network counts it."""

    impressions: int
    """Times the post was shown."""
    interactions: int
    """Reactions, comments and shares."""


@dataclass(frozen=True)
class CollectionWindow:
    """Publication times of the posts whose figures of a day are collected: from `since`
    included to `until` excluded, in UTC."""

    since: datetime
    until: datetime


def previous_day(now: datetime) -> date:
    """Return the day before `now` in UTC, the last full day, which the daily task collects.

    Raises:
        ValueError: When `now` has no time zone.
    """
    if now.tzinfo is None:
        raise ValueError("The time needs a time zone.")
    return (now.astimezone(UTC) - ONE_DAY).date()


def start_of(day: date) -> datetime:
    """Return midnight in UTC at the start of a day."""
    return datetime.combine(day, time.min, tzinfo=UTC)


def collection_window(day: date) -> CollectionWindow:
    """Return when the posts whose figures of `day` are collected were published: during that
    day or the 89 days before it, `STATS_WINDOW_DAYS` days in all.

    Example:
        For December 4, 2026, from September 6 at midnight to December 5 at midnight, in UTC.
    """
    return CollectionWindow(
        since=start_of(day - (STATS_WINDOW_DAYS - 1) * ONE_DAY),
        until=start_of(day + ONE_DAY),
    )


def age_in_days(*, published_at: datetime, day: date) -> int:
    """Return how many days after its publication a day comes, in UTC: 0 on the day itself,
    negative before it.

    Raises:
        ValueError: When `published_at` has no time zone.
    """
    if published_at.tzinfo is None:
        raise ValueError("The time needs a time zone.")
    return (day - published_at.astimezone(UTC).date()).days
