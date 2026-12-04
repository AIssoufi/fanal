"""Listing the hashtags that the team of the signed-in user uses."""

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.members import find_member
from fanal.application.posts.ports import PostServices
from fanal.domain.hashtags import HashtagUse, rank_hashtags


async def list_hashtags(
    *, caller: AccessClaims, limit: int, services: PostServices
) -> list[HashtagUse]:
    """Return the `limit` hashtags that the most posts of the workspace of the caller use, in the
    text or the thread of a post of any status, with the number of posts that use each one.

    Every member reads them, viewers included, and never those of another workspace.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    member = await find_member(caller=caller, services=services)
    texts = await services.posts.list_texts_with_hashtags(member.workspace_id)
    return rank_hashtags(texts, limit=limit)
