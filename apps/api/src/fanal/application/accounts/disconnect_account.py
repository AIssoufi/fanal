"""Disconnecting a social account from its workspace."""

import uuid

from fanal.application.accounts.admins import find_account_admin
from fanal.application.accounts.errors import AccountNotFoundError
from fanal.application.accounts.ports import AccountServices
from fanal.application.auth.ports import AccessClaims
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, post_jobs_matching
from fanal.domain.posts import PostAction, allowed_actions, next_status


async def disconnect_account(
    *, caller: AccessClaims, account_id: uuid.UUID, services: AccountServices
) -> None:
    """Disconnect an account of the workspace of the caller.

    Fanal forgets its token and lists it no more. Its targets not yet published leave their
    posts; the scheduled posts, and the failed ones, that had one go back to the drafts, as
    « Repasser en brouillon » does: their jobs leave the queue and their failed targets are
    pending again, so that the post goes out on its other accounts once scheduled again. The
    targets published stay, with their statistics. Connecting the same account again brings it
    back, with its settings.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        DemoAccountLockedError: When the caller is the shared demo account, whatever its role.
        AccountRoleNotAllowedError: When the caller is not an admin.
        AccountNotFoundError: When the workspace has no social account of this id, or it was
            disconnected already.
    """
    admin = await find_account_admin(caller=caller, members=services.members)
    workspace_id = admin.workspace_id
    account = await services.accounts.find_account(workspace_id=workspace_id, account_id=account_id)
    if account is None:
        raise AccountNotFoundError
    now = services.clock.now()
    posts = await services.posts.find_posts_on_account_for_update(
        workspace_id=workspace_id, account_id=account_id
    )
    await services.posts.remove_account_targets(workspace_id=workspace_id, account_id=account_id)
    for post_id, status in posts:
        if PostAction.UNSCHEDULE not in allowed_actions(status):
            continue
        await services.posts.save_status(
            workspace_id=workspace_id,
            post_id=post_id,
            status=next_status(status, PostAction.UNSCHEDULE),
            now=now,
        )
        await services.posts.reset_failed_targets(
            workspace_id=workspace_id, post_id=post_id, now=now
        )
        await services.jobs.cancel_queued(
            kind=PUBLISH_TARGET_JOB, workspace_id=workspace_id, matching=post_jobs_matching(post_id)
        )
    await services.accounts.disconnect(workspace_id=workspace_id, account_id=account_id, now=now)
    await services.unit_of_work.commit()
