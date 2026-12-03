"""Dependencies of the authentication routes: the services of the use cases, the visitor's IP
address and the refresh cookie."""

from typing import Annotated

from fastapi import Depends, Request

from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.attempts import SqlAttemptLog
from fanal.adapters.database.repositories.sessions import SqlSessionRepository
from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.dependencies import DatabaseSession, Resources
from fanal.application.auth.ports import AuthServices


def get_auth_services(session: DatabaseSession, resources: Resources) -> AuthServices:
    """Return the dependencies of the use cases, on the database session of the request."""
    return AuthServices(
        accounts=SqlAccountRepository(session),
        sessions=SqlSessionRepository(session),
        attempts=SqlAttemptLog(session),
        passwords=resources.passwords,
        access_tokens=resources.access_tokens,
        clock=resources.clock,
        unit_of_work=session,
    )


def get_client_ip(request: Request) -> str | None:
    """Return the IP address of the visitor, or none when unknown.

    Behind Cloud Run, Uvicorn reads it from `X-Forwarded-For` (`--proxy-headers`).
    """
    return request.client.host if request.client else None


Services = Annotated[AuthServices, Depends(get_auth_services)]
"""Dependencies of the use cases of the authentication."""

ClientIp = Annotated[str | None, Depends(get_client_ip)]
"""IP address of the visitor."""


def get_refresh_token(request: Request) -> str | None:
    """Return the refresh token of the request, from its cookie, or none.

    It is read from the request rather than declared as a parameter: a browser sends the
    cookie by itself, and no client may set it in the documentation of the routes.
    """
    return request.cookies.get(REFRESH_COOKIE_NAME)


RefreshCookie = Annotated[str | None, Depends(get_refresh_token)]
"""Refresh token of the request, from its cookie."""
