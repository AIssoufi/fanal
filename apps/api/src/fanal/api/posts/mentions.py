"""Route of the accounts that the posts may mention, with its bodies."""

from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Query
from pydantic import BaseModel, Field

from fanal.api.auth.dependencies import Caller
from fanal.api.posts.dependencies import Directory, Services
from fanal.api.problems import problem_responses
from fanal.application.posts.search_mentions import search_mentions
from fanal.domain.social_accounts import Network

DEFAULT_MENTION_COUNT = 20
"""Accounts that the route returns when the request names no `limit`."""

MAX_MENTION_COUNT = 100
"""Most accounts that one request may ask for."""

MAX_QUERY_LENGTH = 100
"""Most characters of a search."""

router = APIRouter(prefix="/mentions", tags=["posts"])


class MentionResponse(BaseModel):
    """An account of a network that the text of a post may mention."""

    name: str = Field(description="Name that the network shows.", examples=["Ville de Lyon"])
    handle: str = Field(
        description="Handle with its `@`, which the text of the post holds.",
        examples=["@villedelyon"],
    )
    network: Network = Field(description="Network of the account.", examples=[Network.X])


class MentionListResponse(BaseModel):
    """Accounts that answer the search, in the order of the directory."""

    items: list[MentionResponse]


@router.get(
    "",
    summary="Search the accounts to mention",
    description=(
        "Returns the accounts of the networks that the text of a post may mention, whose name "
        "or handle holds `q`, whatever their case and accents, in the order of the directory: "
        "all of them, up to `limit`, for a blank `q`. The directory is that of the Simulator, "
        "fictitious accounts of the demo, until the real connectors give theirs. Every member "
        "searches them, viewers included. Needs the access token of a session in "
        "`Authorization: Bearer`: without a valid one, 401."
    ),
    response_description="The accounts, at most `limit`.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_mentions(
    caller: Caller,
    services: Services,
    directory: Directory,
    q: Annotated[
        str,
        Query(
            max_length=MAX_QUERY_LENGTH,
            description="Part of the name or of the handle, `@` included or not; up to 100.",
            examples=["lyon"],
        ),
    ] = "",
    limit: Annotated[
        int,
        Query(
            ge=1,
            le=MAX_MENTION_COUNT,
            description="Most accounts to return, from 1 to 100.",
            examples=[6],
        ),
    ] = DEFAULT_MENTION_COUNT,
) -> MentionListResponse:
    """Return the accounts that the posts of the caller may mention."""
    accounts = await search_mentions(
        caller=caller, query=q, limit=limit, services=services, directory=directory
    )
    return MentionListResponse(
        items=[
            MentionResponse(name=account.name, handle=account.handle, network=account.network)
            for account in accounts
        ]
    )
