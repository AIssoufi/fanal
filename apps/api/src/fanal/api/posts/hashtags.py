"""Route of the hashtags that the team uses, with its bodies."""

from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from fanal.api.auth.dependencies import Caller
from fanal.api.posts.dependencies import Services
from fanal.api.problems import problem_responses
from fanal.application.posts.list_hashtags import list_hashtags

DEFAULT_HASHTAG_COUNT = 20
"""Hashtags that the route returns when the request names no `limit`."""

MAX_HASHTAG_COUNT = 100
"""Most hashtags that one request may ask for."""

router = APIRouter(prefix="/hashtags", tags=["posts"])


class HashtagResponse(BaseModel):
    """A hashtag of the team and how many posts use it."""

    tag: str = Field(
        description="The hashtag with its `#`, in the spelling that most posts use.",
        examples=["#artisanat"],
    )
    uses: int = Field(
        description="Number of posts of the workspace that hold it, in their text or thread.",
        examples=[24],
    )


class HashtagListResponse(BaseModel):
    """Hashtags of the team, the most used first, then in alphabetical order."""

    items: list[HashtagResponse]


@router.get(
    "",
    summary="List the hashtags of the team",
    description=(
        "Returns the hashtags that the posts of the workspace use, in their text or their "
        "thread, whatever their status, with the number of posts that use each one: the most "
        "used first, then in alphabetical order. A hashtag is a `#` then a word that holds a "
        "letter, which a letter, a digit, `#`, `&` or `/` does not touch before; its case does "
        "not count, and the spelling that most posts use is returned. Every member reads them, "
        "viewers included. Needs the access token of a session in `Authorization: Bearer`: "
        "without a valid one, 401."
    ),
    response_description="The hashtags, at most `limit`.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_hashtags(
    caller: Caller,
    services: Services,
    limit: Annotated[
        int,
        Query(
            ge=1,
            le=MAX_HASHTAG_COUNT,
            description="Most hashtags to return, from 1 to 100.",
            examples=[6],
        ),
    ] = DEFAULT_HASHTAG_COUNT,
) -> HashtagListResponse:
    """Return the hashtags that the team of the caller uses."""
    hashtags = await list_hashtags(caller=caller, limit=limit, services=services)
    return HashtagListResponse(
        items=[HashtagResponse(tag=hashtag.tag, uses=hashtag.uses) for hashtag in hashtags]
    )
