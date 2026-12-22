"""Routes of the posts of the workspace of the signed-in user: listing, reading, writing,
changing, deleting, moving, scheduling and reviewing them."""

import uuid
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Body, Query

from fanal.api.auth.dependencies import Caller
from fanal.api.posts.dependencies import Services
from fanal.api.posts.responses import Presenter
from fanal.api.posts.schemas import (
    QUERY_MAX_LENGTH,
    ApprovalRequest,
    ChangesRequest,
    PostAuthorResponse,
    PostCreateRequest,
    PostEventResponse,
    PostHistoryResponse,
    PostListResponse,
    PostMoveRequest,
    PostResponse,
    PostUpdateRequest,
)
from fanal.api.problems import problem_responses
from fanal.application.posts.approve_post import approve_post
from fanal.application.posts.cancel_decision import cancel_decision
from fanal.application.posts.create_post import create_post
from fanal.application.posts.delete_post import delete_post
from fanal.application.posts.get_post import get_post
from fanal.application.posts.get_post_history import get_post_history
from fanal.application.posts.list_posts import list_posts
from fanal.application.posts.move_post import move_post
from fanal.application.posts.ports import (
    KEEP,
    NewPost,
    PostChanges,
    PostEvent,
    PostFilters,
)
from fanal.application.posts.publish_post_now import publish_post_now
from fanal.application.posts.request_post_changes import request_post_changes
from fanal.application.posts.retry_post import retry_post
from fanal.application.posts.schedule_post import schedule_post
from fanal.application.posts.submit_post import submit_post
from fanal.application.posts.unschedule_post import unschedule_post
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

PUBLISHERS_DESCRIPTION = (
    "An editor whose posts go through a review (`requires_review` of the session), or whose "
    "post goes out on an account that asks a review of the editors (`settings.requires_review` "
    "of the account), gets 403 `review-required`: they submit the post instead."
)
"""Who may schedule or publish a post without a review, for the descriptions of those routes."""

REVIEWERS_DESCRIPTION = "Admins only: an editor or a viewer gets 403 `role-not-allowed`."
"""Who reviews the submitted posts, for the descriptions of the routes of the reviews."""

PENDING_DESCRIPTION = (
    "Only a post that waits for a review (`pending_review`) is decided: any other answers 409 "
    "`post-not-pending-review`."
)
"""Which posts a review decides, for the descriptions of the routes of the reviews."""

EDITABLE_DESCRIPTION = (
    "Only a draft or a post sent back by a review can change: any other answers 409."
)
"""Which posts may change, for the descriptions of the routes that change one."""

SCHEDULABLE_DESCRIPTION = (
    "Only a draft goes out this way: any other post answers 409 `post-not-schedulable`, a post "
    "sent back by a review going through a new review first."
)
"""Which posts may be scheduled, for the descriptions of the routes that schedule one."""

READY_DESCRIPTION = (
    "The post needs a text, an account, and texts that fit the limit of each network of its "
    "accounts (Facebook 63 206 characters, LinkedIn 3 000, YouTube 5 000, TikTok 2 200, X 280, "
    "where a link counts 23), its text counting with the signature of each account (a blank "
    "line, then `settings.signature`), and a description for each of its images: otherwise "
    "422, with one issue per missing value (`no_text`, `no_account`, `no_date`, `past_date`, "
    "`too_long`, `no_alt_text` on `media.<rank from 0>`)."
)
"""What a post needs to go out, for the descriptions of the routes that schedule one."""


def post_changes(body: PostUpdateRequest) -> PostChanges:
    """Return the changes of a body: a field left out keeps its value, and so do a null body,
    null accounts, a null thread and null media, while a null title, date or repetition is
    cleared."""
    given = body.model_fields_set
    return PostChanges(
        title=body.title if "title" in given else KEEP,
        body=KEEP if body.body is None else body.body,
        scheduled_at=body.scheduled_at if "scheduled_at" in given else KEEP,
        account_ids=KEEP if body.account_ids is None else tuple(body.account_ids),
        repeat_rule=body.repeat_rule if "repeat_rule" in given else KEEP,
        thread=KEEP if body.thread is None else tuple(body.thread),
        media_ids=KEEP if body.media_ids is None else tuple(body.media_ids),
    )


@router.get(
    "",
    summary="List the posts",
    description=(
        "Returns the posts of the workspace that the filters keep: the last changed first, or "
        f"the earliest planned date first with `sort=scheduled`. Every member reads them, "
        f"viewers included. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The posts kept, with their thread, their accounts and their media.",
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
    presenter: Presenter,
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
    networks = frozenset() if network is None else frozenset({network})
    filters = PostFilters(statuses=frozenset(status), networks=networks, query=q, sort=sort)
    posts = await list_posts(caller=caller, filters=filters, services=services)
    return PostListResponse(items=await presenter.many(posts))


@router.post(
    "",
    status_code=HTTPStatus.CREATED,
    summary="Write a post",
    description=(
        "Saves a new draft written by the signed-in user, on the accounts given, with its "
        "thread and its media if any. Its planned date, if any, is kept without scheduling it. "
        f"{WRITERS_DESCRIPTION} "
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
async def post_posts(
    body: PostCreateRequest, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Save a new draft of the caller."""
    post = NewPost(
        title=body.title,
        body=body.body,
        scheduled_at=body.scheduled_at,
        account_ids=tuple(body.account_ids),
        repeat_rule=body.repeat_rule,
        thread=tuple(body.thread),
        media_ids=tuple(body.media_ids),
    )
    return await presenter.one(await create_post(caller=caller, post=post, services=services))


@router.get(
    "/{post_id}",
    summary="Read a post",
    description=(
        "Returns a post of the workspace, such as a draft to resume in the editor. Every member "
        f"reads it, viewers included. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, with its thread, its accounts and its media.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_posts_item(
    post_id: uuid.UUID, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Return a post of the workspace of the caller."""
    return await presenter.one(await get_post(caller=caller, post_id=post_id, services=services))


@router.patch(
    "/{post_id}",
    summary="Change a post",
    description=(
        "Replaces the values given: a field left out keeps its value, a null title or date is "
        "cleared, new accounts replace those of the post, a new thread its old messages, and "
        "new media its old ones. "
        f"{EDITABLE_DESCRIPTION} "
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
    post_id: uuid.UUID,
    body: PostUpdateRequest,
    caller: Caller,
    services: Services,
    presenter: Presenter,
) -> PostResponse:
    """Change a post of the workspace of the caller."""
    post = await update_post(
        caller=caller, post_id=post_id, changes=post_changes(body), services=services
    )
    return await presenter.one(post)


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


@router.post(
    "/{post_id}/move",
    summary="Move a post to another date",
    description=(
        "Changes the planned date of a post and nothing else: it keeps its status and its "
        "repetition, and the jobs that wait to publish it follow the new date. The body gives "
        "the date that the user saw, as the API answered it: when the post has another one by "
        "now, 409 `post-changed`. A draft and a post sent back by a review move for admins and "
        "editors; a post that waits for a review for admins only, else 403 "
        "`post-move-admin-only`; a scheduled post for admins and for the editors whose post "
        "needs no review, else 403 `post-move-review-required`. A post published or being sent "
        "answers 409 `post-already-sent`, a failed one 409 `post-move-failed-post`. A new date "
        "that is not ahead answers 422 `past_date`. A refusal changes nothing; `move` of each "
        f"post tells beforehand whether the user may move it. {WRITERS_DESCRIPTION} "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, at its new date.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def move_posts_item(
    post_id: uuid.UUID,
    body: PostMoveRequest,
    caller: Caller,
    services: Services,
    presenter: Presenter,
) -> PostResponse:
    """Move a post of the workspace of the caller to another date."""
    post = await move_post(
        caller=caller,
        post_id=post_id,
        scheduled_at=body.scheduled_at,
        seen_scheduled_at=body.seen_scheduled_at,
        services=services,
    )
    return await presenter.one(post)


@router.post(
    "/{post_id}/schedule",
    summary="Schedule a post",
    description=(
        "Schedules a draft for its planned date, on each of its accounts; it keeps its "
        f"repetition. {READY_DESCRIPTION} A date that is not ahead also answers 422. "
        f"{SCHEDULABLE_DESCRIPTION} {WRITERS_DESCRIPTION} "
        f"{PUBLISHERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, scheduled.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def schedule_posts_item(
    post_id: uuid.UUID, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Schedule a draft of the workspace of the caller for its planned date."""
    post = await schedule_post(caller=caller, post_id=post_id, services=services)
    return await presenter.one(post)


@router.post(
    "/{post_id}/publish-now",
    summary="Publish a post now",
    description=(
        "Schedules a draft for the time of the request, on each of its accounts, so that the "
        "queue sends it at once; its planned date becomes that time. Until the queue runs, the "
        f"post stays scheduled. {READY_DESCRIPTION} {SCHEDULABLE_DESCRIPTION} "
        f"{WRITERS_DESCRIPTION} "
        f"{PUBLISHERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, scheduled for now.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def publish_posts_item_now(
    post_id: uuid.UUID, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Schedule a draft of the workspace of the caller for now."""
    post = await publish_post_now(caller=caller, post_id=post_id, services=services)
    return await presenter.one(post)


@router.post(
    "/{post_id}/unschedule",
    summary="Send a post back to the drafts",
    description=(
        "Cancels a scheduled post, or takes back a failed one to change it, such as its text for "
        "the network that refused it: the post becomes a draft again, with its date, accounts "
        "and repetition, and the jobs that wait to publish it leave the queue. Its failed "
        "targets are pending again, with the last answer of their network, to go out once it is "
        "scheduled again; a target already published stays published and is never sent again. "
        "Only a scheduled or a failed post "
        "goes back: any other answers 409 `post-not-unschedulable`. "
        f"{WRITERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, back in the drafts.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def unschedule_posts_item(
    post_id: uuid.UUID, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Send a scheduled or failed post of the workspace of the caller back to the drafts."""
    post = await unschedule_post(caller=caller, post_id=post_id, services=services)
    return await presenter.one(post)


@router.post(
    "/{post_id}/retry",
    summary="Send a failed post again",
    description=(
        "Sends a failed post again as it is, on the accounts where it failed: their targets are "
        "pending again and go out at the next run of the queue, while the published ones are "
        "never sent again. The post is scheduled until the queue settles it, and keeps its "
        "date. Only a failed post with a failed account left goes out again: any other answers "
        f"409 `post-not-retryable`. {WRITERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, scheduled again.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def retry_posts_item(
    post_id: uuid.UUID, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Send a failed post of the workspace of the caller again as it is."""
    post = await retry_post(caller=caller, post_id=post_id, services=services)
    return await presenter.one(post)


def event_response(event: PostEvent) -> PostEventResponse:
    """Return the body of an event of the history of a post."""
    member = event.member
    return PostEventResponse(
        kind=event.kind,
        member=None if member is None else PostAuthorResponse(id=member.id, name=member.name),
        at=event.at,
        comment=event.comment,
    )


@router.post(
    "/{post_id}/submit",
    summary="Submit a post for a review",
    description=(
        "Sends a draft, or a post sent back by a review, to the admins of the workspace: it "
        "waits for a review (`pending_review`), and nobody changes it meanwhile. Only an editor "
        "whose posts go through a review (`requires_review` of the session), whose post goes "
        "out on an account that asks a review of the editors (`settings.requires_review` of the "
        "account), or whose post a review sent back, submits: anyone else gets 409 "
        "`review-not-required`, and schedules or publishes the post instead. Any other post "
        "answers 409 `post-not-submittable`. "
        f"{READY_DESCRIPTION} A date that is not ahead also answers 422. "
        f"{WRITERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, waiting for a review.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def submit_posts_item(
    post_id: uuid.UUID, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Submit a post of the workspace of the caller to its admins."""
    post = await submit_post(caller=caller, post_id=post_id, services=services)
    return await presenter.one(post)


@router.post(
    "/{post_id}/approve",
    summary="Approve a submitted post",
    description=(
        "Approves a post that waits for a review and schedules it for its planned date, on each "
        "of its accounts. The member who submitted it receives an e-mail, with the comment of "
        "the admin when the body gives one; the body is optional. The post is checked "
        f"again: {READY_DESCRIPTION} A date passed meanwhile also answers 422; ask for changes "
        f"then. {PENDING_DESCRIPTION} {REVIEWERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, scheduled.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def approve_posts_item(
    post_id: uuid.UUID,
    caller: Caller,
    services: Services,
    presenter: Presenter,
    body: Annotated[ApprovalRequest | None, Body()] = None,
) -> PostResponse:
    """Approve a submitted post of the workspace of the caller, which schedules it."""
    comment = body.comment if body is not None else None
    post = await approve_post(caller=caller, post_id=post_id, comment=comment, services=services)
    return await presenter.one(post)


@router.post(
    "/{post_id}/request-changes",
    summary="Ask for changes on a submitted post",
    description=(
        "Sends a post that waits for a review back to the drafts of its team "
        "(`changes_requested`), with a comment that the member who submitted it receives by "
        "e-mail; they change it, then submit it again. A blank comment answers 422 "
        f"`blank_comment`. {PENDING_DESCRIPTION} {REVIEWERS_DESCRIPTION} "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, sent back to its author.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def request_changes_posts_item(
    post_id: uuid.UUID,
    body: ChangesRequest,
    caller: Caller,
    services: Services,
    presenter: Presenter,
) -> PostResponse:
    """Send a submitted post of the workspace of the caller back to its author."""
    post = await request_post_changes(
        caller=caller, post_id=post_id, comment=body.comment, services=services
    )
    return await presenter.one(post)


@router.post(
    "/{post_id}/cancel-decision",
    summary="Cancel my decision on a post",
    description=(
        "Cancels the last decision on a post, an approval or a request of changes, which puts "
        "it back among the posts to review (`pending_review`): « Annuler ma décision » of the "
        "Review screen. Only the admin who took that decision cancels it, while the post stays "
        "as it left it: an approved post before its date, a post sent back before its author "
        "changes or submits it; otherwise 409 `decision-not-cancellable`. The decision leaves "
        "the history of the post; the publications of an approved post leave the queue, and so "
        "does the e-mail of the decision, unless it was sent already. No body. "
        f"{REVIEWERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The post, waiting for a review again.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def cancel_decision_posts_item(
    post_id: uuid.UUID, caller: Caller, services: Services, presenter: Presenter
) -> PostResponse:
    """Cancel the last decision of the caller on a post of their workspace."""
    post = await cancel_decision(caller=caller, post_id=post_id, services=services)
    return await presenter.one(post)


@router.get(
    "/{post_id}/history",
    summary="Read the history of a post",
    description=(
        "Returns what happened to a post, the latest event first: the decisions of its reviews, "
        "with their comments, and its submissions, then the writing of its draft, and whether "
        "the caller may still cancel its last decision (`can_cancel_decision`). Every member "
        f"reads it, viewers included. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The events of the post.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_posts_item_history(
    post_id: uuid.UUID, caller: Caller, services: Services
) -> PostHistoryResponse:
    """Return the history of a post of the workspace of the caller."""
    history = await get_post_history(caller=caller, post_id=post_id, services=services)
    return PostHistoryResponse(
        items=[event_response(event) for event in history.events],
        can_cancel_decision=history.can_cancel_decision,
    )
