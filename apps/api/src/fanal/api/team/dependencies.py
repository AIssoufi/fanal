"""Dependencies of the routes of the team: the services of their use cases."""

from typing import Annotated

from fastapi import Depends

from fanal.adapters.database.repositories.invitations import SqlInvitationRepository
from fanal.adapters.database.repositories.team import SqlTeamRepository
from fanal.api.auth.dependencies import Services as AuthServicesDependency
from fanal.api.dependencies import DatabaseSession
from fanal.application.team.ports import TeamServices


def get_team_services(session: DatabaseSession, auth: AuthServicesDependency) -> TeamServices:
    """Return the dependencies of the use cases, on the database session of the request."""
    return TeamServices(
        auth=auth,
        team=SqlTeamRepository(session),
        invitations=SqlInvitationRepository(session),
    )


Services = Annotated[TeamServices, Depends(get_team_services)]
"""Dependencies of the use cases of the team."""
