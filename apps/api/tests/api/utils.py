"""Helpers of the tests of the routes."""

from http import HTTPStatus

from httpx2 import Response

from fanal.api.problems import PROBLEM_MEDIA_TYPE, PROBLEM_TYPE_BASE

BASE_URL = "https://testserver"
"""Address of the API in the tests: HTTPS, or the client would not send the `Secure` cookie."""


def assert_problem(response: Response, *, status: HTTPStatus, code: str) -> None:
    """Check that a response is the problem `code`, with its status."""
    assert response.status_code == status
    assert response.headers["content-type"] == PROBLEM_MEDIA_TYPE
    assert response.json()["type"] == f"{PROBLEM_TYPE_BASE}{code}"
    assert response.json()["status"] == status
