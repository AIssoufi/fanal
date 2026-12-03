"""Problems answered for the refusals of the authentication use cases."""

import math
from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fanal.api.auth.cookies import clear_refresh_cookie
from fanal.api.problems import ProblemError, problem_response
from fanal.application.auth.errors import (
    AuthError,
    EmailTakenError,
    InvalidCredentialsError,
    InvalidSessionError,
    NoWorkspaceError,
    TooManyAttemptsError,
)

RETRY_AFTER_HEADER = "Retry-After"
"""Header that tells, in seconds, when to try again after a 429."""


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
