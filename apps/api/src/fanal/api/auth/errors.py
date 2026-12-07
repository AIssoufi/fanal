"""Problems answered for the refusals of the authentication use cases."""

import math
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fanal.api.auth.cookies import clear_refresh_cookie
from fanal.api.problems import ProblemError, ValidationIssue, problem_response
from fanal.application.auth.errors import (
    AuthError,
    DemoAccountLockedError,
    DemoUnavailableError,
    EmailTakenError,
    GoogleSignInUnavailableError,
    InvalidAccessTokenError,
    InvalidCredentialsError,
    InvalidResetLinkError,
    InvalidSessionError,
    NoWorkspaceError,
    TooManyAttemptsError,
    WrongPasswordError,
)

RETRY_AFTER_HEADER = "Retry-After"
"""Header that tells, in seconds, when to try again after a 429."""

AUTHENTICATE_HEADER = "WWW-Authenticate"
"""Header of a 401 that tells which credentials the route expects."""

BEARER_CHALLENGE = "Bearer"
"""Credentials of the routes of a signed-in user: an access token in `Authorization: Bearer`."""

CURRENT_PASSWORD_FIELD = "current_password"  # noqa: S105 (name of a field)
"""Field of the current password in the body of `POST /me/password`."""


def problem_for(error: AuthError) -> ProblemError:
    """Return the problem that answers a refusal of the authentication."""
    match error:
        case InvalidCredentialsError():
            return ProblemError(
                status=HTTPStatus.UNAUTHORIZED,
                code="invalid-credentials",
                title="Wrong e-mail address or password",
                detail=str(error),
            )
        case EmailTakenError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="email-taken",
                title="E-mail address already used",
                detail=str(error),
            )
        case NoWorkspaceError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="no-workspace",
                title="No workspace",
                detail=str(error),
            )
        case InvalidSessionError():
            return ProblemError(
                status=HTTPStatus.UNAUTHORIZED,
                code="invalid-session",
                title="Session closed",
                detail=str(error),
            )
        case InvalidResetLinkError():
            return ProblemError(
                status=HTTPStatus.BAD_REQUEST,
                code="invalid-reset-link",
                title="Invalid password reset link",
                detail=str(error),
            )
        case InvalidAccessTokenError():
            return ProblemError(
                status=HTTPStatus.UNAUTHORIZED,
                code="invalid-access-token",
                title="Invalid access token",
                detail=str(error),
                headers={AUTHENTICATE_HEADER: BEARER_CHALLENGE},
            )
        case WrongPasswordError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(
                        field=CURRENT_PASSWORD_FIELD, code="wrong_password", message=str(error)
                    )
                ],
            )
        case DemoUnavailableError():
            return ProblemError(
                status=HTTPStatus.SERVICE_UNAVAILABLE,
                code="demo-unavailable",
                title="Demo unavailable",
                detail=str(error),
            )
        case GoogleSignInUnavailableError():
            return ProblemError(
                status=HTTPStatus.SERVICE_UNAVAILABLE,
                code="google-sign-in-unavailable",
                title="Sign-in with Google unavailable",
                detail=str(error),
            )
        case DemoAccountLockedError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="demo-account-locked",
                title="Shared demo account",
                detail=str(error),
            )
        case TooManyAttemptsError():
            seconds = max(1, math.ceil(error.retry_after.total_seconds()))
            return ProblemError(
                status=HTTPStatus.TOO_MANY_REQUESTS,
                code="too-many-attempts",
                title="Too many attempts",
                detail=f"Too many attempts: try again in {seconds} seconds.",
                headers={RETRY_AFTER_HEADER: str(seconds)},
            )
    raise TypeError(f"No problem answers {type(error).__name__}.")


async def handle_auth_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer a refusal of the authentication; a closed session also drops its cookie."""
    if not isinstance(error, AuthError):
        raise error
    problem = problem_for(error)
    response = problem_response(problem.problem, headers=problem.headers)
    if isinstance(error, InvalidSessionError):
        clear_refresh_cookie(response)
    return response


def install_auth_error_handler(app: FastAPI) -> None:
    """Answer the refusals of the authentication as problems."""
    app.add_exception_handler(AuthError, handle_auth_error)
