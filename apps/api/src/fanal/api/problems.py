"""Errors of the API in the problem details format of RFC 9457, `application/problem+json`.

A route raises `ProblemError`; FastAPI's own errors, such as an unknown route or an invalid
body, take the same format. The `type` of a problem specific to Fanal is a URI under
`PROBLEM_TYPE_BASE`, which names the problem: the web app reads it to pick its message.
"""

from collections.abc import Mapping, Sequence
from http import HTTPStatus
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from pydantic import BaseModel, ConfigDict, Field
from starlette.exceptions import HTTPException

from fanal.domain.social_accounts import Network

PROBLEM_MEDIA_TYPE = "application/problem+json"
"""Media type of an error body."""

PROBLEM_TYPE_BASE = "https://fanal.issoufi.fr/problems/"
"""Start of the `type` of the problems of Fanal, followed by their code, such as
`email-taken`. It identifies the problem; no page is served there."""

GENERIC_PROBLEM_TYPE = "about:blank"
"""`type` of a problem that its HTTP status says all about, such as an unknown route."""

UNKNOWN_STATUS_PHRASE = "Error"
"""Title of a problem whose HTTP status has no standard reason phrase."""

BODY_LOCATION = "body"
"""First part of the location of an error in the request body, left out of its field."""


class Problem(BaseModel):
    """Error of the API (RFC 9457)."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "type": f"{PROBLEM_TYPE_BASE}invalid-credentials",
                    "title": "Wrong e-mail address or password",
                    "status": 401,
                    "detail": "The e-mail address or the password is wrong.",
                }
            ]
        }
    )

    type: str = Field(
        default=GENERIC_PROBLEM_TYPE,
        description=f"Kind of problem: `{PROBLEM_TYPE_BASE}<code>`, or `about:blank`.",
    )
    title: str = Field(description="Short summary of the kind of problem, in English.")
    status: int = Field(description="HTTP status of the response.")
    detail: str | None = Field(default=None, description="What went wrong this time.")


class ValidationIssue(BaseModel):
    """One invalid value of a request."""

    field: str = Field(description="Field of the body, such as `password`, or other location.")
    code: str = Field(description="Rule broken, such as `string_too_short` or `password_rules`.")
    message: str = Field(description="Explanation, in English, for the developers.")
    network: Network | None = Field(
        default=None,
        description="Network whose limit a text passes, for `too_long` only.",
        examples=[Network.X],
    )
    excess: int | None = Field(
        default=None,
        description="Characters beyond the limit of that network, for `too_long` only.",
        examples=[12],
    )


class ValidationProblem(Problem):
    """Error of a request whose values break the rules of the API."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "type": f"{PROBLEM_TYPE_BASE}invalid-request",
                    "title": "Invalid request",
                    "status": 422,
                    "detail": "Some values break the rules of the API.",
                    "errors": [
                        {
                            "field": "password",
                            "code": "password_rules",
                            "message": "The password breaks these rules: digit.",
                        }
                    ],
                }
            ]
        }
    )

    errors: list[ValidationIssue] = Field(description="Each invalid value.")


class ProblemError(Exception):
    """Error that a route raises, answered as a problem.

    Args:
        status: HTTP status of the response.
        code: End of the `type` URI, such as `email-taken`.
        title: Short summary of the kind of problem.
        detail: What went wrong this time.
        headers: Headers of the response, such as `Retry-After`.
        errors: Each invalid value, for a problem about the values of the request.
    """

    def __init__(
        self,
        *,
        status: HTTPStatus,
        code: str,
        title: str,
        detail: str | None = None,
        headers: Mapping[str, str] | None = None,
        errors: Sequence[ValidationIssue] = (),
    ) -> None:
        super().__init__(detail or title)
        problem_type = f"{PROBLEM_TYPE_BASE}{code}"
        self.problem = (
            ValidationProblem(
                type=problem_type, title=title, status=status, detail=detail, errors=list(errors)
            )
            if errors
            else Problem(type=problem_type, title=title, status=status, detail=detail)
        )
        self.headers = dict(headers or {})


def problem_response(problem: Problem, *, headers: Mapping[str, str] | None = None) -> JSONResponse:
    """Return the response of a problem, without its empty members."""
    return JSONResponse(
        problem.model_dump(mode="json", exclude_none=True),
        status_code=problem.status,
        media_type=PROBLEM_MEDIA_TYPE,
        headers=headers,
    )


def describe_field(location: tuple[int | str, ...]) -> str:
    """Return the field of an error location, such as `password` for `("body", "password")`."""
    parts = location[1:] if location[:1] == (BODY_LOCATION,) else location
    return ".".join(str(part) for part in parts) or BODY_LOCATION


def status_phrase(status: int) -> str:
    """Return the reason phrase of an HTTP status, such as "Not Found", or "Error" if unknown."""
    try:
        return HTTPStatus(status).phrase
    except ValueError:
        return UNKNOWN_STATUS_PHRASE


async def handle_problem_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer a `ProblemError` raised by a route."""
    if not isinstance(error, ProblemError):
        raise error
    return problem_response(error.problem, headers=error.headers)


async def handle_http_exception(_request: Request, error: Exception) -> JSONResponse:
    """Answer an HTTP error of FastAPI or Starlette, such as 404 or 405, as a generic problem."""
    if not isinstance(error, HTTPException):
        raise error
    title = status_phrase(error.status_code)
    detail = error.detail if isinstance(error.detail, str) and error.detail != title else None
    problem = Problem(title=title, status=error.status_code, detail=detail)
    return problem_response(problem, headers=error.headers)


async def handle_validation_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer an invalid request with each invalid value, never echoing the values themselves,
    which may hold a password."""
    if not isinstance(error, RequestValidationError):
        raise error
    issues = [
        ValidationIssue(
            field=describe_field(tuple(issue.get("loc", ()))),
            code=str(issue.get("type", "invalid")),
            message=str(issue.get("msg", "")),
        )
        for issue in error.errors()
    ]
    problem = ValidationProblem(
        type=f"{PROBLEM_TYPE_BASE}invalid-request",
        title="Invalid request",
        status=HTTPStatus.UNPROCESSABLE_CONTENT,
        detail="Some values break the rules of the API.",
        errors=issues,
    )
    return problem_response(problem)


async def handle_unexpected_error(_request: Request, _error: Exception) -> JSONResponse:
    """Answer an error that no route expected as a generic 500, telling nothing of its cause.

    Starlette raises the error again once answered, so that the logs and Sentry still get it.
    """
    status = HTTPStatus.INTERNAL_SERVER_ERROR
    return problem_response(Problem(title=status.phrase, status=status))


def install_problem_handlers(app: FastAPI) -> None:
    """Answer every error of the application as a problem."""
    app.add_exception_handler(ProblemError, handle_problem_error)
    app.add_exception_handler(HTTPException, handle_http_exception)
    app.add_exception_handler(RequestValidationError, handle_validation_error)
    app.add_exception_handler(Exception, handle_unexpected_error)


def problem_responses(*statuses: HTTPStatus) -> dict[int | str, dict[str, Any]]:
    """Return the documented error responses of a route, for its `responses` argument.

    A 422 is documented with the list of the invalid values; the others with a plain problem.
    """
    return {
        status.value: {
            "model": ValidationProblem if status == HTTPStatus.UNPROCESSABLE_CONTENT else Problem,
            "description": status.phrase,
        }
        for status in statuses
    }


def use_problem_media_type(document: dict[str, Any]) -> dict[str, Any]:
    """Move the error bodies of an OpenAPI document from `application/json` to the media type
    of the problems, which FastAPI cannot set per response. Running it twice changes nothing."""
    for operations in document.get("paths", {}).values():
        for operation in operations.values():
            for status, response in operation.get("responses", {}).items():
                content = response.get("content", {})
                is_error = str(status).isdigit() and int(status) >= HTTPStatus.BAD_REQUEST
                if is_error and "application/json" in content:
                    content[PROBLEM_MEDIA_TYPE] = content.pop("application/json")
    return document
