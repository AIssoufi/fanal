"""Moving a post to another date, its queued jobs with it."""

import uuid
from datetime import datetime

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import (
    PastMoveDateError,
    PostChangedError,
    PostNotFoundError,
    PostNotMovableError,
)
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_writer
from fanal.application.posts.moves import find_move_refusal
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, post_jobs_matching
from fanal.domain.posts import MoveRefusal, PostStatus


async def move_post(
    *,
    caller: AccessClaims,
    post_id: uuid.UUID,
    scheduled_at: datetime,
    seen_scheduled_at: datetime | None,
    services: PostServices,
) -> StoredPost:
    """Move a post of the workspace of the caller to another date, and return it.

    Only its date changes: it keeps its status and its repetition. The jobs that wait to publish
    a scheduled post follow it in the same transaction, on each of its accounts. When a
    dispatcher already holds one of them, the post is being sent: moving it would leave that job
    to publish it at once, so nothing changes. A post already at that date is left as it is.

    Args:
        caller: The member who moves the post.
        post_id: The post to move.
        scheduled_at: Its new date, ahead of now.
        seen_scheduled_at: The date that the caller saw, none for a post without a date.
        services: What the use case depends on.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotMovableError: When the caller cannot move the post, or its status forbids it.
        PostChangedError: When the post no longer has the date that the caller saw.
        PastMoveDateError: When the new date is not ahead.
    """
    member = await find_writer(caller=caller, services=services)
    workspace_id = member.workspace_id
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    post = await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
    # Read once the post is locked: waiting for a dispatcher takes time.
    now = services.clock.now()
    refusal = find_move_refusal(member=member, post=post, now=now)
    if refusal is not None:
        raise PostNotMovableError(refusal)
    if post.scheduled_at != seen_scheduled_at:
        raise PostChangedError
    if scheduled_at <= now:
        raise PastMoveDateError
    if scheduled_at == post.scheduled_at:
        return post

    if status is PostStatus.SCHEDULED:
        are_jobs_moved = await services.jobs.reschedule_queued(
            kind=PUBLISH_TARGET_JOB,
            workspace_id=workspace_id,
            matching=post_jobs_matching(post_id),
            run_at=scheduled_at,
        )
        if not are_jobs_moved:
            raise PostNotMovableError(MoveRefusal.BEING_SENT)
    await services.posts.save_date(
        workspace_id=workspace_id, post_id=post_id, scheduled_at=scheduled_at, now=now
    )
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
