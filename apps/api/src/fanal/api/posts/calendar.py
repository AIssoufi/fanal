"""Route of the calendar: the posts of the workspace planned in a period."""

from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import AwareDatetime

from fanal.api.auth.dependencies import Caller
from fanal.api.media.dependencies import Storage
from fanal.api.posts.dependencies import Services
from fanal.api.posts.router import SIGNED_IN_DESCRIPTION, post_response
from fanal.api.posts.schemas import PostListResponse
from fanal.api.problems import problem_responses
from fanal.application.posts.list_calendar import CALENDAR_MAX_SPAN, list_calendar
from fanal.application.posts.ports import Period
from fanal.domain.social_accounts import Network

EXAMPLE_PERIOD_START = "2026-11-29T23:00:00Z"
"""Start of the example period: Monday 30 November 2026 at midnight in Paris, the first day of
the grid of December 2026."""

EXAMPLE_PERIOD_END = "2027-01-03T23:00:00Z"
"""End of the example period: Monday 4 January 2027 at midnight in Paris, after the 35 days of
the grid of December 2026."""

router = APIRouter(prefix="/calendar", tags=["posts"])


@router.get(
    "",
    summary="List the posts of a period",
    description=(
        "Returns the posts of the workspace whose planned date falls in the period, from "
        "`from`, included, to `to`, excluded, whatever their status: the earliest first, then "
        "the last changed first. A draft without a date is never listed. `networks` keeps the "
        "posts that go out on one of the networks given, by one of their accounts at least. "
        f"The period lasts {CALENDAR_MAX_SPAN.days} days at most: a longer one, one that does "
        "not end after it starts, or a moment without its offset, answers 422. Every member "
        f"reads the calendar, viewers included. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The posts of the period, with their thread, their accounts and media.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_calendar(
    caller: Caller,
    services: Services,
    storage: Storage,
    start: Annotated[
        AwareDatetime,
        Query(
            alias="from",
            description="Start of the period, included, with its offset.",
            examples=[EXAMPLE_PERIOD_START],
        ),
    ],
    end: Annotated[
        AwareDatetime,
        Query(
            alias="to",
            description="End of the period, excluded, with its offset.",
            examples=[EXAMPLE_PERIOD_END],
        ),
    ],
    networks: Annotated[
        list[Network],
        Query(
            description=(
                "Networks to keep, repeated for several (`networks=facebook&networks=x`); "
                "any if none."
            ),
            examples=[[Network.FACEBOOK, Network.X]],
        ),
    ] = [],  # noqa: B006 (FastAPI copies the default of each request)
) -> PostListResponse:
    """Return the posts of the workspace of the caller planned in the period."""
    posts = await list_calendar(
        caller=caller,
        period=Period(start=start, end=end),
        networks=frozenset(networks),
        services=services,
    )
    return PostListResponse(items=[post_response(post, storage) for post in posts])
