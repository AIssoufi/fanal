"""Dependencies of the deletion of an account: the services of its use case, and its cookie."""

from typing import Annotated

from fastapi import Depends, Request

from fanal.adapters.database.repositories.departures import SqlDepartureRepository
from fanal.adapters.database.repositories.jobs import SqlWaitingEmails
from fanal.api.auth.dependencies import Services as AuthServicesDependency
from fanal.api.auth.google_redirects import DELETION_COOKIE_NAME
from fanal.api.dependencies import DatabaseSession
from fanal.application.profile.ports import DeletionServices


def get_deletion_services(
    session: DatabaseSession, auth: AuthServicesDependency
) -> DeletionServices:
    """Return the dependencies of the use case, on the database session of the request."""
    return DeletionServices(
        auth=auth,
        departures=SqlDepartureRepository(session),
        waiting_emails=SqlWaitingEmails(session),
    )


Services = Annotated[DeletionServices, Depends(get_deletion_services)]
"""Dependencies of the deletion of an account."""


def get_deletion_proof(request: Request) -> str | None:
    """Return the token of the proof from Google, from its cookie, or none.

    It is read from the request rather than declared as a parameter, as the refresh token is: a
    browser sends the cookie by itself.
    """
    return request.cookies.get(DELETION_COOKIE_NAME)


DeletionProof = Annotated[str | None, Depends(get_deletion_proof)]
"""Token of the proof from Google, from its cookie."""
