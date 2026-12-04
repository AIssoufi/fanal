"""Reading one post of the workspace of the signed-in user, such as a draft to resume."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import PostNotFoundError
from fanal.application.posts.members import find_member
from fanal.application.posts.ports import PostServices, StoredPost


async def get_post(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Return a post of the workspace of the caller.

    Every member reads the posts of their workspace, viewers included.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        PostNotFoundError: When the workspace has no post of this id, whether it never existed,
            was deleted or belongs to another workspace.
    """
    member = await find_member(caller=caller, services=services)
    post = await services.posts.find(workspace_id=member.workspace_id, post_id=post_id)
    if post is None:
        raise PostNotFoundError
    return post
