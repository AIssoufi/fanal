"""Sending a scheduled or failed post back to the drafts."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import PostNotFoundError, PostNotUnschedulableError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_writer
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, post_jobs_matching
from fanal.domain.posts import PostAction, PostStatus, allowed_actions


async def unschedule_post(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Send a scheduled post of the workspace of the caller back to the drafts, or a failed one
    to be changed, and return it.

    The jobs that wait to publish it leave the queue, so that scheduling it again at another
    date never sends it at the old one. Its failed targets are pending again, with the last
    answer of their network, so that they go out once it is scheduled again; a target already
    published stays published and is never sent again. The post keeps its date, its accounts and
    its repetition.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotUnschedulableError: When the post is neither scheduled nor failed.
    """
    member = await find_writer(caller=caller, services=services)
    workspace_id = member.workspace_id
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    if PostAction.UNSCHEDULE not in allowed_actions(status):
        raise PostNotUnschedulableError(status)
    now = services.clock.now()
    await services.posts.save_status(
        workspace_id=workspace_id, post_id=post_id, status=PostStatus.DRAFT, now=now
    )
    await services.posts.reset_failed_targets(workspace_id=workspace_id, post_id=post_id, now=now)
    await services.jobs.cancel_queued(
        kind=PUBLISH_TARGET_JOB, workspace_id=workspace_id, matching=post_jobs_matching(post_id)
    )
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
