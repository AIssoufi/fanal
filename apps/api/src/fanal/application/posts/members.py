"""The workspace and the role of the user who calls a use case of the posts."""

from fanal.application.auth.ports import AccessClaims, SessionIdentity
from fanal.application.members import find_member as find_workspace_member
from fanal.application.posts.errors import RoleNotAllowedError
from fanal.application.posts.ports import PostServices
from fanal.domain.workspaces import can_write_posts


async def find_member(*, caller: AccessClaims, services: PostServices) -> SessionIdentity:
    """Return the caller with the workspace they work in.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    return await find_workspace_member(caller=caller, members=services.members)


async def find_writer(*, caller: AccessClaims, services: PostServices) -> SessionIdentity:
    """Return the caller with their workspace, once their role lets them change posts.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
    """
    member = await find_member(caller=caller, services=services)
    if not can_write_posts(member.role):
        raise RoleNotAllowedError
    return member
