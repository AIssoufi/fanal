"""Submitting a post to the admins, for an editor whose posts go through a review, or who posts on
an account that asks one."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import (
    PostNotFoundError,
    PostNotReadyError,
    PostNotSubmittableError,
    ReviewNotRequiredError,
)
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_writer, needs_review
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.posts.scheduling import post_content_issues
from fanal.domain.posts import PostAction, allowed_actions, next_status
from fanal.domain.publishing import date_issue


async def submit_post(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Send a draft, or a post whose changes were asked, to the admins of the workspace, and
    return it.

    The post waits for a review, which approves and schedules it or sends it back with a
    comment; nobody changes it meanwhile. It is checked as a scheduled post is, its date ahead
    included. Nothing changes when something is missing.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        ReviewNotRequiredError: When the caller is an admin, or an editor whose posts go out
            without a review, on a draft none of whose accounts asks one. A post sent back by a
            review always goes back to it.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotSubmittableError: When the post is neither a draft nor sent back by a review.
        PostNotReadyError: When the post has no text, no account, no date ahead, a text too
            long for one of its networks, or an image without description.
    """
    member = await find_writer(caller=caller, services=services)
    workspace_id = member.workspace_id
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    if PostAction.SUBMIT not in allowed_actions(status):
        raise PostNotSubmittableError(status)
    post = await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
    if not needs_review(member=member, post=post):
        raise ReviewNotRequiredError
    now = services.clock.now()
    issues = post_content_issues(post)
    missing_date = date_issue(scheduled_at=post.scheduled_at, now=now)
    if missing_date is not None:
        issues.append(missing_date)
    if issues:
        raise PostNotReadyError(issues)

    await services.posts.save_status(
        workspace_id=workspace_id,
        post_id=post_id,
        status=next_status(status, PostAction.SUBMIT),
        now=now,
    )
    await services.posts.save_submission(
        workspace_id=workspace_id, post_id=post_id, submitter_id=member.user_id, now=now
    )
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
