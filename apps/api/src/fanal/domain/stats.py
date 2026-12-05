"""Daily figures of the published posts: which day the daily task collects, for which posts, and
how the Stats screen adds them up over a period."""

import uuid
from collections import defaultdict
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from enum import StrEnum

from fanal.domain.social_accounts import Network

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


class StatsPeriod(StrEnum):
    """Period of the Stats screen, which ends on the last day collected."""

    WEEK = "7d"
    """« 7 jours », day by day."""
    MONTH = "30d"
    """« 30 jours », week by week."""
    QUARTER = "90d"
    """« 3 mois », week by week."""


class Granularity(StrEnum):
    """Step of the chart of the interactions."""

    DAY = "day"
    WEEK = "week"


PERIOD_DAYS: Mapping[StatsPeriod, int] = {
    StatsPeriod.WEEK: 7,
    StatsPeriod.MONTH: 30,
    StatsPeriod.QUARTER: STATS_WINDOW_DAYS,
}
"""Days of each period."""

PERIOD_GRANULARITY: Mapping[StatsPeriod, Granularity] = {
    StatsPeriod.WEEK: Granularity.DAY,
    StatsPeriod.MONTH: Granularity.WEEK,
    StatsPeriod.QUARTER: Granularity.WEEK,
}
"""Step of the chart of each period: « Par jour » over 7 days, « Par semaine » otherwise."""

DAYS_PER_WEEK = 7
"""Days of a week, from Monday to Sunday."""

TOP_POSTS_COUNT = 3
"""Posts that « Publications les plus engageantes » lists (Stats mockup)."""


@dataclass(frozen=True)
class DayRange:
    """Days from `start` to `end`, both included."""

    start: date
    end: date

    def holds(self, day: date) -> bool:
        """Tell whether a day falls in the range."""
        return self.start <= day <= self.end


@dataclass(frozen=True)
class TargetDay:
    """The figures of one published target on one day, with its network."""

    target_id: uuid.UUID
    network: Network
    day: date
    figures: DailyFigures


@dataclass(frozen=True)
class NetworkFigures:
    """What the posts of one network did over a period."""

    network: Network
    posts: int
    """Posts published on the network during the period."""
    figures: DailyFigures


@dataclass(frozen=True)
class RankedTarget:
    """A published target and its interactions over a period."""

    target_id: uuid.UUID
    interactions: int


def period_days(*, period: StatsPeriod, last_day: date) -> DayRange:
    """Return the days of a period that ends on `last_day`.

    Example:
        Seven days up to Wednesday, December 2, 2026 run from Thursday, November 26.
    """
    return DayRange(start=last_day - (PERIOD_DAYS[period] - 1) * ONE_DAY, end=last_day)


def split_days(*, days: DayRange, granularity: Granularity) -> list[DayRange]:
    """Cut a range into the bars of the chart: one per day, or one per week from Monday to
    Sunday, the first and the last cut to the range.

    Example:
        By week, November 3 to December 2, 2026 gives November 3 to 8, then four weeks from a
        Monday, the last one from November 30 to December 2.
    """
    if granularity is Granularity.DAY:
        count = (days.end - days.start).days + 1
        return [
            DayRange(start=day, end=day) for day in (days.start + n * ONE_DAY for n in range(count))
        ]
    ranges: list[DayRange] = []
    start = days.start
    while start <= days.end:
        sunday = start + (DAYS_PER_WEEK - 1 - start.weekday()) * ONE_DAY
        end = min(sunday, days.end)
        ranges.append(DayRange(start=start, end=end))
        start = end + ONE_DAY
    return ranges


def add_up(figures: Iterable[DailyFigures]) -> DailyFigures:
    """Return the sum of figures; none for no figure."""
    impressions = interactions = 0
    for figure in figures:
        impressions += figure.impressions
        interactions += figure.interactions
    return DailyFigures(impressions=impressions, interactions=interactions)


def interactions_by_range(
    *, target_days: Iterable[TargetDay], ranges: Sequence[DayRange]
) -> list[int]:
    """Return the interactions of each range, in their order; a day out of every range counts
    nowhere."""
    totals = [0] * len(ranges)
    for target_day in target_days:
        for index, day_range in enumerate(ranges):
            if day_range.holds(target_day.day):
                totals[index] += target_day.figures.interactions
                break
    return totals


def rank_targets(
    target_days: Iterable[TargetDay], *, limit: int = TOP_POSTS_COUNT
) -> list[RankedTarget]:
    """Return the targets with the most interactions, at most `limit`: the most interactions
    first, then the most impressions, then by id, so that the order never changes."""
    interactions: defaultdict[uuid.UUID, int] = defaultdict(int)
    impressions: defaultdict[uuid.UUID, int] = defaultdict(int)
    for target_day in target_days:
        interactions[target_day.target_id] += target_day.figures.interactions
        impressions[target_day.target_id] += target_day.figures.impressions
    ranked = sorted(
        interactions,
        key=lambda target_id: (-interactions[target_id], -impressions[target_id], target_id),
    )
    return [
        RankedTarget(target_id=target_id, interactions=interactions[target_id])
        for target_id in ranked[:limit]
    ]


def figures_by_network(
    *,
    networks: Iterable[Network],
    published: Iterable[Network],
    target_days: Iterable[TargetDay],
) -> list[NetworkFigures]:
    """Return what each network did over a period, in the order of the networks: those of the
    accounts, and any other that published or has figures.

    Args:
        networks: Networks of the accounts of the workspace.
        published: Network of each post published during the period, one per post.
        target_days: Figures of the period, target by target and day by day.
    """
    posts: defaultdict[Network, int] = defaultdict(int)
    for network in published:
        posts[network] += 1
    figures: defaultdict[Network, list[DailyFigures]] = defaultdict(list)
    for target_day in target_days:
        figures[target_day.network].append(target_day.figures)
    shown = set(networks) | set(posts) | set(figures)
    return [
        NetworkFigures(network=network, posts=posts[network], figures=add_up(figures[network]))
        for network in Network
        if network in shown
    ]
