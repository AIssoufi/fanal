"""Dependencies of the authentication routes: the services of the use cases, the visitor's IP
address, the refresh cookie and the access token of a signed-in user."""

from typing import Annotated

from fastapi import Depends, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.attempts import SqlAttemptLog
from fanal.adapters.database.repositories.deletion_proofs import SqlDeletionProofRepository
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.database.repositories.password_resets import SqlPasswordResetRepository
from fanal.adapters.database.repositories.sessions import SqlSessionRepository
from fanal.adapters.security.sign_in_seal import JwtSignInSeal, JwtSignUpSeal
from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.dependencies import DatabaseSession, Resources
from fanal.application.auth.errors import InvalidAccessTokenError
from fanal.application.auth.ports import (
    AccessClaims,
    AuthServices,
    GoogleSignInServices,
    PendingSignUpSeal,
)


def get_auth_services(session: DatabaseSession, resources: Resources) -> AuthServices:
    """Return the dependencies of the use cases, on the database session of the request."""
    return AuthServices(
        accounts=SqlAccountRepository(session),
        sessions=SqlSessionRepository(session),
        password_resets=SqlPasswordResetRepository(session),
        deletion_proofs=SqlDeletionProofRepository(session),
        attempts=SqlAttemptLog(session),
        jobs=SqlJobs(session),
        passwords=resources.passwords,
        access_tokens=resources.access_tokens,
        clock=resources.clock,
        unit_of_work=session,
        attempt_limits=resources.attempt_limits,
    )


def get_client_ip(request: Request) -> str | None:
    """Return the IP address of the visitor, or none when unknown.

    Behind Cloud Run, Uvicorn reads it from `X-Forwarded-For` (`--proxy-headers`).
    """
    return request.client.host if request.client else None


Services = Annotated[AuthServices, Depends(get_auth_services)]
"""Dependencies of the use cases of the authentication."""


def get_sign_up_seal(resources: Resources) -> PendingSignUpSeal:
    """Return the seal of the addresses that Google verified without an account. The step of the
    sign-up needs it even when the OAuth client of Google is gone since: it calls no Google."""
    return JwtSignUpSeal(secret=resources.oauth_secret)


def get_google_services(resources: Resources) -> GoogleSignInServices | None:
    """Return what the sign-in with Google needs, or none without the OAuth client of Google."""
    if resources.google_accounts is None:
        return None
    return GoogleSignInServices(
        google=resources.google_accounts,
        seal=JwtSignInSeal(secret=resources.oauth_secret),
        clock=resources.clock,
        sign_up_seal=get_sign_up_seal(resources),
    )


GoogleServices = Annotated[GoogleSignInServices | None, Depends(get_google_services)]
"""Dependencies of the sign-in with Google; none when it is off."""

SignUpSeal = Annotated[PendingSignUpSeal, Depends(get_sign_up_seal)]
"""Seal of the addresses that Google verified without an account, for the step of the sign-up."""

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


bearer = HTTPBearer(
    auto_error=False,
    scheme_name="accessToken",
    description=(
        "Access token of a session, from `POST /auth/login`, `/auth/signup` or `/auth/refresh`, "
        "valid for 15 minutes."
    ),
)
"""Reads the access token of `Authorization: Bearer`, and gives Swagger its "Authorize" button.
A request without one gets the problem of the API rather than the 403 of FastAPI."""


def get_caller(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)],
    resources: Resources,
) -> AccessClaims:
    """Return the user and the session of the access token of the request.

    Raises:
        InvalidAccessTokenError: When the token is missing, malformed, forged or expired: the
            web app then renews it once.
    """
    if credentials is None:
        raise InvalidAccessTokenError("Send an access token in `Authorization: Bearer`.")
    return resources.access_tokens.read(credentials.credentials, now=resources.clock.now())


Caller = Annotated[AccessClaims, Depends(get_caller)]
"""User and session of the access token of the request."""
