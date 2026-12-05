"""Scheduling a draft for its planned date."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import PostNotReadyError
from fanal.application.posts.members import ensure_no_review, find_publisher
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.posts.scheduling import (
    find_schedulable_post,
    post_content_issues,
    save_schedule,
)
from fanal.domain.publishing import date_issue


async def schedule_post(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Schedule a draft of the workspace of the caller for its planned date, and return it.

    The post goes out at its planned date, on each of its accounts: one job per account waits
    for the dispatcher. It keeps its repetition. Nothing changes when something is missing.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        ReviewRequiredError: When the posts of the caller go through a review, or one of the
            accounts of the post asks one of the editors: they submit it.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotSchedulableError: When the post is not a draft.
        PostNotReadyError: When the post has no text, no account, no date ahead, a text too
            long for one of its networks, or an image without description.
    """
    member = await find_publisher(caller=caller, services=services)
    post = await find_schedulable_post(
        workspace_id=member.workspace_id, post_id=post_id, services=services
    )
    ensure_no_review(member=member, post=post)
    issues = post_content_issues(post)
    scheduled_at = post.scheduled_at
    missing_date = date_issue(scheduled_at=scheduled_at, now=services.clock.now())
    if missing_date is not None:
        issues.append(missing_date)
    if scheduled_at is None or issues:
        raise PostNotReadyError(issues)
    return await save_schedule(
        workspace_id=member.workspace_id,
        post=post,
        scheduled_at=scheduled_at,
        services=services,
    )
