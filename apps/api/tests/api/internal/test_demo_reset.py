"""Tests of `POST /internal/demo-reset` on in-memory doubles: who may call it and what it
answers.

`tests/adapters/database/test_demo.py` replaces the demo on Postgres.
"""

from collections.abc import Iterator
from http import HTTPStatus

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.api.internal.dependencies import get_demo_services
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.security.scheduler_keys import INTERNAL_SECRET as SECRET
from tests.api.internal.test_dispatch import bearer, with_secret
from tests.api.utils import BASE_URL, assert_problem
from tests.application.demo.fakes import NIGHT, DemoDoubles

RESET_PATH = "/internal/demo-reset"
"""Route that Cloud Scheduler calls each night."""


@pytest.fixture
def doubles() -> DemoDoubles:
    """Doubles of the reset."""
    return DemoDoubles()


@pytest.fixture
def demo_client(settings: Settings, doubles: DemoDoubles) -> Iterator[TestClient]:
    """Client of an application with the secret of the tests, whose reset runs on the doubles."""
    app: FastAPI = create_app(with_secret(settings))
    app.dependency_overrides[get_demo_services] = lambda: doubles.services
    with TestClient(app, base_url=BASE_URL) as client:
        yield client


def test_replaces_the_demo_for_the_holder_of_the_secret(
    demo_client: TestClient, doubles: DemoDoubles
) -> None:
    response = demo_client.post(RESET_PATH, headers=bearer(SECRET))

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {"members": 4, "accounts": 5, "posts": 30}
    assert doubles.demo.replaced_at == [NIGHT]
    assert doubles.unit_of_work.commits == 1
    assert doubles.heartbeat.commits_before == [1]


@pytest.mark.parametrize(
    "headers", [{}, bearer("wrong"), {"Authorization": SECRET}], ids=["none", "wrong", "no scheme"]
)
def test_refuses_any_other_caller(
    demo_client: TestClient, doubles: DemoDoubles, headers: dict[str, str]
) -> None:
    response = demo_client.post(RESET_PATH, headers=headers)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")
    assert doubles.demo.replaced_at == []
    assert doubles.heartbeat.commits_before == []


def test_is_left_out_of_the_api_document(demo_client: TestClient) -> None:
    paths = demo_client.get("/openapi.json").json()["paths"]

    assert RESET_PATH not in paths


def test_checks_the_caller_before_the_database(settings: Settings) -> None:
    app = create_app(with_secret(settings))

    with TestClient(app, base_url=BASE_URL) as client:
        refused = client.post(RESET_PATH)
        allowed = client.post(RESET_PATH, headers=bearer(SECRET))

    assert_problem(refused, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")
    assert_problem(allowed, status=HTTPStatus.SERVICE_UNAVAILABLE, code="database-unavailable")


def test_answers_only_a_post(demo_client: TestClient) -> None:
    response = demo_client.get(RESET_PATH, headers=bearer(SECRET))

    assert response.status_code == HTTPStatus.METHOD_NOT_ALLOWED
