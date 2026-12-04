"""The workspace and the role of the user who calls a use case of the media."""

from fanal.application.auth.ports import AccessClaims, SessionIdentity
from fanal.application.media.errors import MediaRoleNotAllowedError
from fanal.application.media.ports import MediaServices
from fanal.application.members import find_member
from fanal.domain.workspaces import can_write_posts


async def find_media_member(*, caller: AccessClaims, services: MediaServices) -> SessionIdentity:
    """Return the caller with the workspace they work in.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    return await find_member(caller=caller, members=services.members)


async def find_media_writer(*, caller: AccessClaims, services: MediaServices) -> SessionIdentity:
    """Return the caller with their workspace, once their role lets them write posts, and so
    upload and describe their media.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        MediaRoleNotAllowedError: When the caller is a viewer.
    """
    member = await find_media_member(caller=caller, services=services)
    if not can_write_posts(member.role):
        raise MediaRoleNotAllowedError
    return member
