"""Listing the posts of the workspace of the signed-in user, filtered and sorted."""

import uuid
from dataclasses import replace

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import PostNotFoundError
from fanal.application.posts.members import find_member
from fanal.application.posts.ports import PostFilters, PostServices, StoredPost


def normalize_filters(filters: PostFilters) -> PostFilters:
    """Return the filters with the searched text without its surrounding blanks, and no text to
    search when only blanks were typed."""
    query = filters.query.strip() if filters.query is not None else ""
    return replace(filters, query=query or None)


async def list_posts(
    *, caller: AccessClaims, filters: PostFilters, services: PostServices
) -> list[StoredPost]:
    """Return the posts of the workspace of the caller that the filters keep, in their order.

    Every member reads the posts of their workspace, viewers included, and never another's.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    member = await find_member(caller=caller, services=services)
    return await services.posts.search(
        workspace_id=member.workspace_id, filters=normalize_filters(filters)
    )


async def read_saved_post(
    *, workspace_id: uuid.UUID, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Return a post of a workspace, as a use case just saved it.

    Raises:
        PostNotFoundError: When the post is gone, deleted meanwhile by another member.
    """
    post = await services.posts.find(workspace_id=workspace_id, post_id=post_id)
    if post is None:
        raise PostNotFoundError
    return post
