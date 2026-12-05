"""Problems answered for the refusals of the use cases of the social accounts."""

from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fanal.api.problems import ProblemError, problem_response
from fanal.application.accounts.errors import (
    AccountError,
    AccountNotFoundError,
    AccountRoleNotAllowedError,
)


def problem_for(error: AccountError) -> ProblemError:
    """Return the problem that answers a refusal of the social accounts."""
    match error:
        case AccountRoleNotAllowedError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="role-not-allowed",
                title="Role not allowed",
                detail=str(error),
            )
        case AccountNotFoundError():
            return ProblemError(
                status=HTTPStatus.NOT_FOUND,
                code="account-not-found",
                title="Account not found",
                detail=str(error),
            )
    raise TypeError(f"No problem answers {type(error).__name__}.")


async def handle_account_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer a refusal of the social accounts as a problem."""
    if not isinstance(error, AccountError):
        raise error
    problem = problem_for(error)
    return problem_response(problem.problem, headers=problem.headers)


def install_account_error_handler(app: FastAPI) -> None:
    """Answer the refusals of the social accounts as problems."""
    app.add_exception_handler(AccountError, handle_account_error)
