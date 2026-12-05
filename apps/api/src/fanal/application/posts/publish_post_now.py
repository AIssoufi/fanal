"""Publishing a draft at once."""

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


async def publish_post_now(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Schedule a draft of the workspace of the caller for now, and return it.

    Its planned date becomes the time of the request, so that its jobs, one per account, are due
    at once: the next run of the dispatcher sends it. A repetition comes back each day at that
    time. Nothing changes when something is missing.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        ReviewRequiredError: When the posts of the caller go through a review, or one of the
            accounts of the post asks one of the editors: they submit it.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotSchedulableError: When the post is not a draft.
        PostNotReadyError: When the post has no text, no account, a text too long for one of
            its networks, or an image without description.
    """
    member = await find_publisher(caller=caller, services=services)
    post = await find_schedulable_post(
        workspace_id=member.workspace_id, post_id=post_id, services=services
    )
    ensure_no_review(member=member, post=post)
    issues = post_content_issues(post)
    if issues:
        raise PostNotReadyError(issues)
    return await save_schedule(
        workspace_id=member.workspace_id,
        post=post,
        scheduled_at=services.clock.now(),
        services=services,
    )
