"""Problems answered for the refusals of the use cases of the media."""

from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fanal.api.problems import ProblemError, ValidationIssue, problem_response
from fanal.application.media.errors import (
    MediaError,
    MediaNotFoundError,
    MediaRoleNotAllowedError,
    UploadRefusedError,
)
from fanal.domain.media import UploadIssue

UPLOAD_ISSUE_FIELDS = {
    UploadIssue.UNSUPPORTED_TYPE: "mime_type",
    UploadIssue.EMPTY_FILE: "size",
    UploadIssue.TOO_LARGE: "size",
}
"""Field of `POST /media/upload-url` that each issue of an upload is about."""


def problem_for(error: MediaError) -> ProblemError:
    """Return the problem that answers a refusal of the media."""
    match error:
        case MediaNotFoundError():
            return ProblemError(
                status=HTTPStatus.NOT_FOUND,
                code="media-not-found",
                title="Media not found",
                detail=str(error),
            )
        case MediaRoleNotAllowedError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="role-not-allowed",
                title="Role not allowed",
                detail=str(error),
            )
        case UploadRefusedError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(
                        field=UPLOAD_ISSUE_FIELDS[error.issue],
                        code=error.issue.value,
                        message=str(error),
                    )
                ],
            )
    raise TypeError(f"No problem answers {type(error).__name__}.")


async def handle_media_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer a refusal of the media as a problem."""
    if not isinstance(error, MediaError):
        raise error
    problem = problem_for(error)
    return problem_response(problem.problem, headers=problem.headers)


def install_media_error_handler(app: FastAPI) -> None:
    """Answer the refusals of the media as problems."""
    app.add_exception_handler(MediaError, handle_media_error)
