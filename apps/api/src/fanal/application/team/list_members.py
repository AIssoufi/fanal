"""Reading the team of a workspace."""

from fanal.application.auth.ports import AccessClaims
from fanal.application.team.members import find_team_member
from fanal.application.team.ports import StoredMember, TeamServices


async def list_members(*, caller: AccessClaims, services: TeamServices) -> list[StoredMember]:
    """Return the members of the caller's workspace, in the order they joined it.

    Every member reads them, viewers included.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    member = await find_team_member(caller=caller, services=services)
    return await services.team.list_members(member.workspace_id)
