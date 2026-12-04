"""Problems answered for the refusals of the use cases of the posts."""

from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fanal.api.problems import ProblemError, ValidationIssue, problem_response
from fanal.application.posts.errors import (
    PostError,
    PostNotEditableError,
    PostNotFoundError,
    RoleNotAllowedError,
    UnknownAccountsError,
)

ACCOUNT_IDS_FIELD = "account_ids"
"""Field of the accounts in the body of `POST /posts` and `PATCH /posts/{post_id}`."""


def problem_for(error: PostError) -> ProblemError:
    """Return the problem that answers a refusal of the posts."""
    match error:
        case PostNotFoundError():
            return ProblemError(
                status=HTTPStatus.NOT_FOUND,
                code="post-not-found",
                title="Post not found",
                detail=str(error),
            )
        case PostNotEditableError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-not-editable",
                title="Post no longer editable",
                detail=str(error),
            )
        case RoleNotAllowedError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="role-not-allowed",
                title="Role not allowed",
                detail=str(error),
            )
        case UnknownAccountsError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(
                        field=ACCOUNT_IDS_FIELD, code="unknown_account", message=str(error)
                    )
                ],
            )
    raise TypeError(f"No problem answers {type(error).__name__}.")


async def handle_post_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer a refusal of the posts as a problem."""
    if not isinstance(error, PostError):
        raise error
    problem = problem_for(error)
    return problem_response(problem.problem, headers=problem.headers)


def install_post_error_handler(app: FastAPI) -> None:
    """Answer the refusals of the posts as problems."""
    app.add_exception_handler(PostError, handle_post_error)
