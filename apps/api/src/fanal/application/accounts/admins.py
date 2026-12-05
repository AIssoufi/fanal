"""The admin who connects, changes or disconnects the social accounts of their workspace."""

from fanal.application.accounts.errors import AccountRoleNotAllowedError
from fanal.application.auth.ports import AccessClaims, SessionIdentity
from fanal.application.members import MemberDirectory, find_member
from fanal.domain.workspaces import Role


async def find_account_admin(*, caller: AccessClaims, members: MemberDirectory) -> SessionIdentity:
    """Return the caller, an admin of their workspace.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        AccountRoleNotAllowedError: When the caller is not an admin.
    """
    member = await find_member(caller=caller, members=members)
    if member.role is not Role.ADMIN:
        raise AccountRoleNotAllowedError
    return member
