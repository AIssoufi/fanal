"""Sending a failed post again as it is."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import PostNotFoundError, PostNotRetryableError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_writer
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.posts import PostAction, PostStatus, allowed_actions


async def retry_post(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Send a failed post of the workspace of the caller again as it is, and return it.

    Its failed targets are pending again and their jobs are due at once; its published targets
    are never sent again. The post is scheduled until the dispatcher settles it, and keeps its
    date: a daily post comes back from it. Its content is not checked again: it went out as it
    is on its other accounts.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotRetryableError: When the post has not failed, or has no failed target left.
    """
    member = await find_writer(caller=caller, services=services)
    workspace_id = member.workspace_id
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    if PostAction.RETRY not in allowed_actions(status):
        raise PostNotRetryableError(status)
    now = services.clock.now()
    account_ids = await services.posts.reset_failed_targets(
        workspace_id=workspace_id, post_id=post_id, now=now
    )
    if not account_ids:
        raise PostNotRetryableError(status, has_failed_targets=False)
    await services.posts.save_status(
        workspace_id=workspace_id, post_id=post_id, status=PostStatus.SCHEDULED, now=now
    )
    for account_id in account_ids:
        await services.jobs.enqueue(
            kind=PUBLISH_TARGET_JOB,
            payload=publish_target_payload(post_id=post_id, account_id=account_id),
            run_at=now,
            workspace_id=workspace_id,
        )
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
