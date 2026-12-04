"""Routes of the posts of the workspace of the signed-in user: listing, writing, changing and
deleting them."""

import uuid
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Query

from fanal.api.auth.dependencies import Caller
from fanal.api.posts.dependencies import Services
from fanal.api.posts.schemas import (
    QUERY_MAX_LENGTH,
    PostAuthorResponse,
    PostCreateRequest,
    PostListResponse,
    PostResponse,
    PostTargetResponse,
    PostUpdateRequest,
)
from fanal.api.problems import problem_responses
from fanal.application.posts.create_post import create_post
from fanal.application.posts.delete_post import delete_post
from fanal.application.posts.list_posts import list_posts
from fanal.application.posts.ports import KEEP, NewPost, PostChanges, PostFilters, StoredPost
from fanal.application.posts.update_post import update_post
from fanal.domain.posts import PostSort, PostStatus
from fanal.domain.social_accounts import Network

router = APIRouter(prefix="/posts", tags=["posts"])

SIGNED_IN_DESCRIPTION = (
    "Needs the access token of a session in `Authorization: Bearer`: without a valid one, 401. "
    "The posts are those of the workspace of the user: a post of another workspace answers 404."
)
"""What every route of the posts asks for, for their descriptions."""

WRITERS_DESCRIPTION = "Admins and editors only: a viewer gets 403."
"""Who may change the posts, for the descriptions of the routes that do."""

EDITABLE_DESCRIPTION = (
    "Only a draft or a post sent back by a review can change: any other answers 409."
)
"""Which posts may change, for the descriptions of the routes that change one."""


def post_response(post: StoredPost) -> PostResponse:
    """Return the body of a post."""
    return PostResponse(
        id=post.id,
        title=post.title,
        body=post.body,
        status=post.status,
        scheduled_at=post.scheduled_at,
        repeat_rule=post.repeat_rule,
        author=(
            None
            if post.author is None
            else PostAuthorResponse(id=post.author.id, name=post.author.name)
        ),
        thread=list(post.thread),
        targets=[
            PostTargetResponse(
                account_id=target.account_id,
                network=target.network,
                display_name=target.display_name,
                handle=target.handle,
                status=target.status,
            )
            for target in post.targets
        ],
        created_at=post.created_at,
        updated_at=post.updated_at,
    )


def post_changes(body: PostUpdateRequest) -> PostChanges:
    """Return the changes of a body: a field left out keeps its value, and so do a null body
    and null accounts, while a null title or date is cleared."""
    given = body.model_fields_set
    return PostChanges(
        title=body.title if "title" in given else KEEP,
        body=KEEP if body.body is None else body.body,
        scheduled_at=body.scheduled_at if "scheduled_at" in given else KEEP,
        account_ids=KEEP if body.account_ids is None else tuple(body.account_ids),
    )


@router.get(
    "",
    summary="List the posts",
    description=(
        "Returns the posts of the workspace that the filters keep: the last changed first, or "
        f"the earliest planned date first with `sort=scheduled`. Every member reads them, "
        f"viewers included. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The posts kept, with their thread and their accounts.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_posts(
    caller: Caller,
    services: Services,
    status: Annotated[
        list[PostStatus],
        Query(
            description="Statuses to keep, repeated for several (`status=draft`); any if none.",
            examples=[[PostStatus.DRAFT]],
        ),
    ] = [],  # noqa: B006 (FastAPI copies the default of each request)
    network: Annotated[
        Network | None,
        Query(description="Network that a post must go out on, by one of its accounts."),
    ] = None,
    q: Annotated[
        str | None,
        Query(
            max_length=QUERY_MAX_LENGTH,
            description=(
                "Text that the title, the body or a message of the thread holds, whatever the "
                "case; its surrounding blanks are ignored."
            ),
            examples=["live"],
        ),
    ] = None,
    sort: Annotated[
        PostSort,
        Query(description="`updated`: last changed first; `scheduled`: earliest date first."),
    ] = PostSort.UPDATED,
) -> PostListResponse:
    """Return the posts of the workspace of the caller that the filters keep."""
    filters = PostFilters(statuses=frozenset(status), network=network, query=q, sort=sort)
    posts = await list_posts(caller=caller, filters=filters, services=services)
    return PostListResponse(items=[post_response(post) for post in posts])


@router.post(
    "",
    status_code=HTTPStatus.CREATED,
    summary="Write a post",
    description=(
        "Saves a new draft written by the signed-in user, on the accounts given. Its planned "
        f"date, if any, is kept without scheduling it. {WRITERS_DESCRIPTION} "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The draft, saved.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_posts(body: PostCreateRequest, caller: Caller, services: Services) -> PostResponse:
    """Save a new draft of the caller."""
    post = NewPost(
        title=body.title,
        body=body.body,
        scheduled_at=body.scheduled_at,
        account_ids=tuple(body.account_ids),
    )
    return post_response(await create_post(caller=caller, post=post, services=services))


@router.patch(
    "/{post_id}",
    summary="Change a post",
    description=(
        "Replaces the values given: a field left out keeps its value, a null title or date is "
        f"cleared, and new accounts replace those of the post. {EDITABLE_DESCRIPTION} "
        f"{WRITERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, changed.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def patch_post(
    post_id: uuid.UUID, body: PostUpdateRequest, caller: Caller, services: Services
) -> PostResponse:
    """Change a post of the workspace of the caller."""
    post = await update_post(
        caller=caller, post_id=post_id, changes=post_changes(body), services=services
    )
    return post_response(post)


@router.delete(
    "/{post_id}",
    status_code=HTTPStatus.NO_CONTENT,
    summary="Delete a post",
    description=(
        "Deletes a post for the whole team, with its thread and its accounts; its media stay in "
        f"the library. {EDITABLE_DESCRIPTION} {WRITERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post is deleted.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def delete_posts_item(post_id: uuid.UUID, caller: Caller, services: Services) -> None:
    """Delete a post of the workspace of the caller."""
    await delete_post(caller=caller, post_id=post_id, services=services)
