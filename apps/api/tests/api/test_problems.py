"""Tests of the errors of the API, answered in the problem details format (RFC 9457)."""

from http import HTTPStatus
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from starlette.exceptions import HTTPException

from fanal.api.problems import (
    PROBLEM_MEDIA_TYPE,
    PROBLEM_TYPE_BASE,
    ProblemError,
    describe_field,
    install_problem_handlers,
    problem_responses,
    status_phrase,
    use_problem_media_type,
)
from fanal.main import create_app
from fanal.settings import Settings


@pytest.fixture
def app() -> FastAPI:
    """Application with the problem handlers and routes that fail in every way."""
    app = FastAPI()
    install_problem_handlers(app)

    @app.get("/teapot")
    async def teapot() -> None:
        raise ProblemError(
            status=HTTPStatus.IM_A_TEAPOT,
            code="teapot",
            title="I am a teapot",
            detail="Only tea here.",
            headers={"Retry-After": "60"},
        )

    @app.get("/crash")
    async def crash() -> None:
        raise RuntimeError("secret cause")

    @app.get("/odd")
    async def odd() -> None:
        raise HTTPException(status_code=499, detail="Client went away")

    @app.post("/items")
    async def create_item(item: dict[str, int]) -> dict[str, int]:
        return item

    return app


@pytest.fixture
def problem_client(app: FastAPI) -> TestClient:
    """Client that receives the 500 answers instead of the errors behind them."""
    return TestClient(app, raise_server_exceptions=False)


def test_answers_a_problem_error_with_its_type_and_headers(problem_client: TestClient) -> None:
    response = problem_client.get("/teapot")

    assert response.status_code == HTTPStatus.IM_A_TEAPOT
    assert response.headers["content-type"] == PROBLEM_MEDIA_TYPE
    assert response.headers["retry-after"] == "60"
    assert response.json() == {
        "type": f"{PROBLEM_TYPE_BASE}teapot",
        "title": "I am a teapot",
        "status": 418,
        "detail": "Only tea here.",
    }


def test_answers_an_unknown_route_with_a_generic_problem(problem_client: TestClient) -> None:
    response = problem_client.get("/nowhere")

    assert response.status_code == HTTPStatus.NOT_FOUND
    assert response.headers["content-type"] == PROBLEM_MEDIA_TYPE
    assert response.json() == {"type": "about:blank", "title": "Not Found", "status": 404}


def test_answers_a_wrong_method_with_the_allowed_ones(problem_client: TestClient) -> None:
    response = problem_client.get("/items")

    assert response.status_code == HTTPStatus.METHOD_NOT_ALLOWED
    assert response.headers["allow"] == "POST"
    assert response.json()["title"] == "Method Not Allowed"


def test_keeps_the_detail_of_an_http_error_with_an_odd_status(
    problem_client: TestClient,
) -> None:
    response = problem_client.get("/odd")

    assert response.json() == {
        "type": "about:blank",
        "title": "Error",
        "status": 499,
        "detail": "Client went away",
    }


def test_answers_an_unexpected_error_without_its_cause(problem_client: TestClient) -> None:
    response = problem_client.get("/crash")

    assert response.status_code == HTTPStatus.INTERNAL_SERVER_ERROR
    assert response.headers["content-type"] == PROBLEM_MEDIA_TYPE
    assert response.json() == {
        "type": "about:blank",
        "title": "Internal Server Error",
        "status": 500,
    }
    assert "secret" not in response.text


def test_lists_each_invalid_value_without_echoing_it(problem_client: TestClient) -> None:
    response = problem_client.post("/items", json={"count": "not-a-number-but-a-secret"})

    assert response.status_code == HTTPStatus.UNPROCESSABLE_CONTENT
    assert response.headers["content-type"] == PROBLEM_MEDIA_TYPE
    body = response.json()
    assert body["type"] == f"{PROBLEM_TYPE_BASE}invalid-request"
    assert [(error["field"], error["code"]) for error in body["errors"]] == [
        ("count", "int_parsing")
    ]
    assert "secret" not in response.text


def test_reports_a_body_that_is_not_json(problem_client: TestClient) -> None:
    response = problem_client.post(
        "/items", content="{oops", headers={"content-type": "application/json"}
    )

    assert response.status_code == HTTPStatus.UNPROCESSABLE_CONTENT
    assert [error["code"] for error in response.json()["errors"]] == ["json_invalid"]


@pytest.mark.parametrize(
    ("location", "field"),
    [
        (("body", "password"), "password"),
        (("body", "user", "email"), "user.email"),
        (("body", "items", 2, "name"), "items.2.name"),
        (("body",), "body"),
        (("query", "page"), "query.page"),
        ((), "body"),
    ],
)
def test_names_the_field_of_an_error(location: tuple[int | str, ...], field: str) -> None:
    assert describe_field(location) == field


@pytest.mark.parametrize(
    ("status", "phrase"), [(404, "Not Found"), (429, "Too Many Requests"), (499, "Error")]
)
def test_gives_the_phrase_of_a_status(status: int, phrase: str) -> None:
    assert status_phrase(status) == phrase


def test_documents_a_422_with_the_list_of_invalid_values() -> None:
    responses = problem_responses(HTTPStatus.CONFLICT, HTTPStatus.UNPROCESSABLE_CONTENT)

    assert responses[409]["model"].__name__ == "Problem"
    assert responses[422]["model"].__name__ == "ValidationProblem"
    assert responses[409]["description"] == "Conflict"


def test_moves_only_the_error_bodies_to_the_problem_media_type() -> None:
    schema = {"$ref": "#/components/schemas/Problem"}
    document: dict[str, Any] = {
        "paths": {
            "/x": {
                "post": {
                    "responses": {
                        "200": {"content": {"application/json": {"schema": {}}}},
                        "204": {"description": "No Content"},
                        "409": {"content": {"application/json": {"schema": schema}}},
                        "default": {"content": {"application/json": {"schema": {}}}},
                    }
                }
            }
        }
    }

    use_problem_media_type(document)
    use_problem_media_type(document)

    responses = document["paths"]["/x"]["post"]["responses"]
    assert list(responses["200"]["content"]) == ["application/json"]
    assert responses["409"]["content"] == {PROBLEM_MEDIA_TYPE: {"schema": schema}}
    assert list(responses["default"]["content"]) == ["application/json"]


def test_gives_the_problem_media_type_to_every_error_of_the_api(settings: Settings) -> None:
    document = create_app(settings).openapi()

    error_contents = [
        set(response.get("content", {}))
        for operations in document["paths"].values()
        for operation in operations.values()
        for status, response in operation["responses"].items()
        if int(status) >= HTTPStatus.BAD_REQUEST
    ]
    assert error_contents
    assert all(content == {PROBLEM_MEDIA_TYPE} for content in error_contents)
    assert "HTTPValidationError" not in document["components"]["schemas"]
