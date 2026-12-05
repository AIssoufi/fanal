"""Reading the statistics of the workspace of the signed-in user over a period."""

from dataclasses import dataclass

from fanal.application.auth.ports import AccessClaims
from fanal.application.members import find_member
from fanal.application.stats.ports import Publication, StatsReadServices
from fanal.domain.stats import (
    ONE_DAY,
    PERIOD_GRANULARITY,
    DailyFigures,
    DayRange,
    Granularity,
    NetworkFigures,
    StatsPeriod,
    add_up,
    figures_by_network,
    interactions_by_range,
    period_days,
    previous_day,
    rank_targets,
    split_days,
    start_of,
)


@dataclass(frozen=True)
class ChartBar:
    """One bar of the chart of the interactions: a day, or a week cut to the period."""

    days: DayRange
    interactions: int


@dataclass(frozen=True)
class TopPost:
    """One of the posts with the most interactions over the period, on one account."""

    publication: Publication
    interactions: int


@dataclass(frozen=True)
class StatsReport:
    """What the Stats screen shows for a period."""

    period: StatsPeriod
    days: DayRange
    granularity: Granularity
    posts: int
    """Posts published during the period, one per account."""
    accounts: int
    """Accounts of the workspace, the disconnected ones left out."""
    figures: DailyFigures
    """Impressions and interactions of the period, whenever their post was published."""
    chart: list[ChartBar]
    top_posts: list[TopPost]
    networks: list[NetworkFigures]


async def read_stats(
    *, caller: AccessClaims, period: StatsPeriod, services: StatsReadServices
) -> StatsReport:
    """Return the statistics of the workspace of the caller over a period, which ends on the last
    day collected, the day before in UTC.

    Every member reads them, viewers included, and never those of another workspace.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    member = await find_member(caller=caller, members=services.members)
    workspace_id = member.workspace_id
    days = period_days(period=period, last_day=previous_day(services.clock.now()))
    granularity = PERIOD_GRANULARITY[period]
    target_days = await services.stats.list_target_days(
        workspace_id=workspace_id, start=days.start, end=days.end
    )
    published = await services.stats.list_publications(
        workspace_id=workspace_id, since=start_of(days.start), until=start_of(days.end + ONE_DAY)
    )
    networks = await services.stats.list_account_networks(workspace_id)
    ranked = rank_targets(target_days)
    found = await services.stats.find_publications(
        workspace_id=workspace_id, target_ids=[target.target_id for target in ranked]
    )
    publications = {publication.target_id: publication for publication in found}
    bars = split_days(days=days, granularity=granularity)
    return StatsReport(
        period=period,
        days=days,
        granularity=granularity,
        posts=len(published),
        accounts=len(networks),
        figures=add_up(target_day.figures for target_day in target_days),
        chart=[
            ChartBar(days=bar, interactions=interactions)
            for bar, interactions in zip(
                bars, interactions_by_range(target_days=target_days, ranges=bars), strict=True
            )
        ],
        top_posts=[
            TopPost(publication=publications[target.target_id], interactions=target.interactions)
            for target in ranked
            if target.target_id in publications
        ],
        networks=figures_by_network(
            networks=networks,
            published=(publication.network for publication in published),
            target_days=target_days,
        ),
    )
