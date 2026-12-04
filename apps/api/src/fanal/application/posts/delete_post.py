"""Deleting a draft, or a post sent back by a review, for the whole team."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.members import find_writer
from fanal.application.posts.ports import PostServices
from fanal.application.posts.update_post import find_editable_status


async def delete_post(*, caller: AccessClaims, post_id: uuid.UUID, services: PostServices) -> None:
    """Delete a post of the workspace of the caller, with its thread, its targets and the links
    to its media. The media stay in the library of the workspace.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotEditableError: When the post is submitted, scheduled, published or failed.
    """
    member = await find_writer(caller=caller, services=services)
    await find_editable_status(workspace_id=member.workspace_id, post_id=post_id, services=services)
    await services.posts.delete(workspace_id=member.workspace_id, post_id=post_id)
    await services.unit_of_work.commit()
