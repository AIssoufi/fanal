"""Changing a draft, or a post sent back by a review."""

import uuid
from dataclasses import replace

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import PostNotEditableError, PostNotFoundError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_writer
from fanal.application.posts.ports import KEEP, PostChanges, PostServices, StoredPost
from fanal.application.posts.targets import check_accounts, check_media, unique_ids
from fanal.domain.posts import PostStatus, is_editable, normalize_thread, normalize_title


def normalize_changes(changes: PostChanges) -> PostChanges:
    """Return the changes as stored: a title without its surrounding blanks, none when only
    blanks are left, each account and each media once, and a thread without its blank
    messages."""
    title = changes.title if changes.title is KEEP else normalize_title(changes.title)
    account_ids = changes.account_ids
    if account_ids is not KEEP:
        account_ids = unique_ids(account_ids)
    media_ids = changes.media_ids
    if media_ids is not KEEP:
        media_ids = unique_ids(media_ids)
    thread = changes.thread if changes.thread is KEEP else normalize_thread(changes.thread)
    return replace(
        changes, title=title, account_ids=account_ids, thread=thread, media_ids=media_ids
    )


async def find_editable_status(
    *, workspace_id: uuid.UUID, post_id: uuid.UUID, services: PostServices
) -> PostStatus:
    """Return the status of a post of the workspace that its team may still change, locked
    until the end of the transaction.

    Raises:
        PostNotFoundError: When the workspace has no post of this id.
        PostNotEditableError: When the post is submitted, scheduled, published or failed.
    """
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    if not is_editable(status):
        raise PostNotEditableError(status)
    return status


async def update_post(
    *, caller: AccessClaims, post_id: uuid.UUID, changes: PostChanges, services: PostServices
) -> StoredPost:
    """Apply the changes to a post of the workspace of the caller, and return it.

    Any writer of the workspace changes any of its drafts, not only theirs. New accounts replace
    the targets of the post, a new thread its old messages, and new media its old ones.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotEditableError: When the post is submitted, scheduled, published or failed.
        UnknownAccountsError: When an account is not a social account of the workspace.
        UnknownMediaError: When a media is not a media of the library of the workspace.
    """
    member = await find_writer(caller=caller, services=services)
    await find_editable_status(workspace_id=member.workspace_id, post_id=post_id, services=services)
    normalized = normalize_changes(changes)
    if normalized.account_ids is not KEEP:
        await check_accounts(
            workspace_id=member.workspace_id,
            account_ids=normalized.account_ids,
            services=services,
        )
    if normalized.media_ids is not KEEP:
        await check_media(
            workspace_id=member.workspace_id, media_ids=normalized.media_ids, services=services
        )
    await services.posts.update(
        workspace_id=member.workspace_id,
        post_id=post_id,
        changes=normalized,
        now=services.clock.now(),
    )
    await services.unit_of_work.commit()
    return await read_saved_post(
        workspace_id=member.workspace_id, post_id=post_id, services=services
    )
