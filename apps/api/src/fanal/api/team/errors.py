"""Problems answered for the refusals of the use cases of the team."""

from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fanal.api.problems import ProblemError, ValidationIssue, problem_response
from fanal.application.team.errors import (
    AccessNotNeededError,
    AlreadyMemberError,
    InvalidAcceptanceError,
    InvitationNotFoundError,
    LastAdminError,
    MemberElsewhereError,
    MemberNotFoundError,
    NoAdminError,
    TeamError,
    TeamRoleNotAllowedError,
)


def problem_for(error: TeamError) -> ProblemError:
    """Return the problem that answers a refusal of the team."""
    match error:
        case TeamRoleNotAllowedError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="role-not-allowed",
                title="Role not allowed",
                detail=str(error),
            )
        case MemberNotFoundError():
            return ProblemError(
                status=HTTPStatus.NOT_FOUND,
                code="member-not-found",
                title="Member not found",
                detail=str(error),
            )
        case InvitationNotFoundError():
            return ProblemError(
                status=HTTPStatus.NOT_FOUND,
                code="invitation-not-found",
                title="Invitation not found",
                detail=str(error),
            )
        case LastAdminError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="last-admin",
                title="Last admin",
                detail=str(error),
            )
        case AlreadyMemberError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="already-member",
                title="Already a member",
                detail=str(error),
            )
        case AccessNotNeededError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="access-not-needed",
                title="Access not needed",
                detail=str(error),
            )
        case NoAdminError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="no-admin",
                title="No admin",
                detail=str(error),
            )
        case MemberElsewhereError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="member-elsewhere",
                title="Member of another workspace",
                detail=str(error),
            )
        case InvalidAcceptanceError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(field=issue.field, code=issue.code, message=issue.message)
                    for issue in error.issues
                ],
            )
    raise TypeError(f"No problem answers {type(error).__name__}.")


async def handle_team_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer a refusal of the team as a problem."""
    if not isinstance(error, TeamError):
        raise error
    problem = problem_for(error)
    return problem_response(problem.problem, headers=problem.headers)


def install_team_error_handler(app: FastAPI) -> None:
    """Answer the refusals of the team as problems."""
    app.add_exception_handler(TeamError, handle_team_error)
