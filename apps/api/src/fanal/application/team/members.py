"""The workspace and the role of the user who calls a use case of the team."""

from fanal.application.auth.errors import DemoAccountLockedError
from fanal.application.auth.ports import AccessClaims, SessionIdentity
from fanal.application.members import find_member
from fanal.application.team.errors import TeamRoleNotAllowedError
from fanal.application.team.ports import TeamServices
from fanal.domain.demo import DemoLock, is_demo_visitor
from fanal.domain.workspaces import can_manage_team


async def find_team_member(*, caller: AccessClaims, services: TeamServices) -> SessionIdentity:
    """Return the caller with the workspace they work in.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    return await find_member(caller=caller, members=services.auth.accounts)


async def find_team_admin(
    *, caller: AccessClaims, lock: DemoLock, services: TeamServices
) -> SessionIdentity:
    """Return the caller with their workspace, once their role lets them manage its team. The
    shared demo account never does, even as an admin: `lock` says which sentence refuses it.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        DemoAccountLockedError: When the caller is the shared demo account, whatever its role.
        TeamRoleNotAllowedError: When the caller is not an admin.
    """
    member = await find_team_member(caller=caller, services=services)
    if is_demo_visitor(member.email):
        raise DemoAccountLockedError(lock)
    if not can_manage_team(member.role):
        raise TeamRoleNotAllowedError
    return member
