"""Route of the statistics of the workspace, with its bodies."""

import uuid
from datetime import date, datetime
from http import HTTPStatus

from fastapi import APIRouter
from pydantic import BaseModel, Field

from fanal.api.auth.dependencies import Caller
from fanal.api.problems import problem_responses
from fanal.api.stats.dependencies import Services
from fanal.application.stats.read_stats import read_stats
from fanal.domain.social_accounts import Network
from fanal.domain.stats import Granularity, StatsPeriod

router = APIRouter(prefix="/stats", tags=["stats"])


class ChartBarResponse(BaseModel):
    """One bar of the chart of the interactions: a day, or a week cut to the period."""

    start: date = Field(description="First day of the bar.", examples=["2026-11-30"])
    end: date = Field(description="Last day of the bar, included.", examples=["2026-12-02"])
    interactions: int = Field(description="Interactions of these days.", examples=[470])


class TopPostResponse(BaseModel):
    """A post published on one account, among those with the most interactions."""

    post_id: uuid.UUID
    title: str | None = Field(
        description="Title of the post, which only the team sees; none without one.",
        examples=["Coulisses de l’atelier"],
    )
    body: str = Field(description="Text of the post.", examples=["Une journée à l’atelier."])
    network: Network = Field(description="Network of the account.", examples=[Network.LINKEDIN])
    published_at: datetime = Field(description="When the account published it.")
    interactions: int = Field(
        description="Interactions of the post on the account over the period.", examples=[412]
    )


class NetworkStatsResponse(BaseModel):
    """What the posts of one network did over the period."""

    network: Network = Field(examples=[Network.FACEBOOK])
    posts: int = Field(description="Posts published on the network during the period.")
    impressions: int = Field(description="Times its posts were shown.")
    interactions: int = Field(description="Reactions, comments and shares of its posts.")


class StatsResponse(BaseModel):
    """Statistics of the workspace over a period, as the Stats screen shows them."""

    period: StatsPeriod
    start: date = Field(description="First day of the period.", examples=["2026-11-03"])
    end: date = Field(
        description="Last day of the period, the last day collected: the day before, in UTC.",
        examples=["2026-12-02"],
    )
    granularity: Granularity = Field(
        description="Step of `chart`: one bar per day over 7 days, per week otherwise."
    )
    posts: int = Field(description="Posts published during the period, one per account.")
    accounts: int = Field(description="Social accounts of the workspace, disconnected ones aside.")
    impressions: int = Field(description="Times the posts were shown during the period.")
    interactions: int = Field(
        description="Reactions, comments and shares of the posts during the period."
    )
    chart: list[ChartBarResponse] = Field(description="Interactions bar by bar, oldest first.")
    top_posts: list[TopPostResponse] = Field(
        description="The three posts with the most interactions over the period, one per account."
    )
    networks: list[NetworkStatsResponse] = Field(
        description="One row per network of the accounts, or that published or has figures, in "
        "the order of the networks."
    )


@router.get(
    "",
    summary="Read the statistics of the workspace",
    description=(
        "Returns what the readers did with the posts of the workspace over `period`, 7, 30 or "
        "90 days, which ends on the last day collected, the day before in UTC: the posts "
        "published, one per account, the impressions and the interactions of these days, "
        "whenever their post was published, the interactions bar by bar, by day over 7 days and "
        "by week from Monday otherwise, the three posts with the most interactions, and one row "
        "per network. The daily collection fills the figures (`docs/stats.md`). Every member "
        "reads them, viewers included. Needs the access token of a session in "
        "`Authorization: Bearer`: without a valid one, 401."
    ),
    response_description="The statistics of the period.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_stats(
    caller: Caller, services: Services, period: StatsPeriod = StatsPeriod.MONTH
) -> StatsResponse:
    """Return the statistics of the workspace of the caller over a period."""
    report = await read_stats(caller=caller, period=period, services=services)
    return StatsResponse(
        period=report.period,
        start=report.days.start,
        end=report.days.end,
        granularity=report.granularity,
        posts=report.posts,
        accounts=report.accounts,
        impressions=report.figures.impressions,
        interactions=report.figures.interactions,
        chart=[
            ChartBarResponse(start=bar.days.start, end=bar.days.end, interactions=bar.interactions)
            for bar in report.chart
        ],
        top_posts=[
            TopPostResponse(
                post_id=top.publication.post_id,
                title=top.publication.title,
                body=top.publication.body,
                network=top.publication.network,
                published_at=top.publication.published_at,
                interactions=top.interactions,
            )
            for top in report.top_posts
        ],
        networks=[
            NetworkStatsResponse(
                network=row.network,
                posts=row.posts,
                impressions=row.figures.impressions,
                interactions=row.figures.interactions,
            )
            for row in report.networks
        ],
    )
