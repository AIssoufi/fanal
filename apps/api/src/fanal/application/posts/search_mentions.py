"""Searching the accounts that the posts of the signed-in user may mention."""

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.members import find_member
from fanal.application.posts.ports import MentionDirectory, PostServices
from fanal.domain.mentions import MentionableAccount


async def search_mentions(
    *,
    caller: AccessClaims,
    query: str,
    limit: int,
    services: PostServices,
    directory: MentionDirectory,
) -> list[MentionableAccount]:
    """Return the first `limit` accounts of the directory whose name or handle holds the query,
    whatever their case and accents; all of them, up to the limit, for a blank query.

    Every member searches them, viewers included.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    await find_member(caller=caller, services=services)
    return await directory.search(query=query, limit=limit)
