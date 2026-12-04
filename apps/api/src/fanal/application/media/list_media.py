"""Reading the library of media of a workspace."""

from fanal.application.auth.ports import AccessClaims
from fanal.application.media.members import find_media_member
from fanal.application.media.ports import MediaServices, StoredMedia


async def list_media(*, caller: AccessClaims, services: MediaServices) -> list[StoredMedia]:
    """Return the media of the caller's workspace, the last uploaded first. Every member reads
    them, viewers included.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    member = await find_media_member(caller=caller, services=services)
    return await services.media.search(workspace_id=member.workspace_id)
