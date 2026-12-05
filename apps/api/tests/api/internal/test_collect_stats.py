"""Tests of `POST /internal/collect-stats` on in-memory doubles: who may call it and what it
answers.

`tests/test_cli_database.py` collects the figures on Postgres.
"""

from collections.abc import Iterator
from dataclasses import replace
from http import HTTPStatus

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.api.internal.dependencies import get_stats_services
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.security.scheduler_keys import INTERNAL_SECRET as SECRET
from tests.api.internal.test_dispatch import bearer, with_secret
from tests.api.utils import BASE_URL, assert_problem
from tests.application.stats.fakes import StatsDoubles

COLLECT_PATH = "/internal/collect-stats"
"""Route that Cloud Scheduler calls each morning."""


@pytest.fixture
def doubles() -> StatsDoubles:
    """Doubles of the collection, with a post published two days before the run and another
    whose network gives nothing."""
    stats_doubles = StatsDoubles()
    stats_doubles.published_days_ago(2)
    missing = stats_doubles.published_days_ago(1)
    stats_doubles.source.failing.add(missing.external_id)
    return stats_doubles


@pytest.fixture
def stats_client(settings: Settings, doubles: StatsDoubles) -> Iterator[TestClient]:
    """Client of an application with the secret of the tests, whose collection runs on the
    doubles."""
    app: FastAPI = create_app(with_secret(settings))
    app.dependency_overrides[get_stats_services] = lambda: doubles.services
    app.state.resources = replace(app.state.resources, clock=doubles.clock)
    with TestClient(app, base_url=BASE_URL) as client:
        yield client


def test_collects_the_day_before_for_the_holder_of_the_secret(
    stats_client: TestClient, doubles: StatsDoubles
) -> None:
    response = stats_client.post(COLLECT_PATH, headers=bearer(SECRET))

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {"day": "2026-12-04", "collected": 1, "failed": 1}
    assert len(doubles.stats.saved) == 1


def test_collects_the_day_asked(stats_client: TestClient, doubles: StatsDoubles) -> None:
    response = stats_client.post(COLLECT_PATH, params={"day": "2026-12-03"}, headers=bearer(SECRET))

    assert response.json()["day"] == "2026-12-03"
    assert {request.day.isoformat() for request in doubles.source.requests} == {"2026-12-03"}


@pytest.mark.parametrize("day", ["hier", "2026-13-01", "2026-12-04T06:00"])
def test_refuses_a_day_that_is_not_a_date(stats_client: TestClient, day: str) -> None:
    response = stats_client.post(COLLECT_PATH, params={"day": day}, headers=bearer(SECRET))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


@pytest.mark.parametrize(
    "headers", [{}, bearer("wrong"), {"Authorization": SECRET}], ids=["none", "wrong", "no scheme"]
)
def test_refuses_any_other_caller(
    stats_client: TestClient, doubles: StatsDoubles, headers: dict[str, str]
) -> None:
    response = stats_client.post(COLLECT_PATH, headers=headers)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")
    assert doubles.source.requests == []
    assert doubles.stats.saved == {}


def test_checks_the_caller_before_the_database(settings: Settings) -> None:
    app = create_app(with_secret(settings))

    with TestClient(app, base_url=BASE_URL) as client:
        refused = client.post(COLLECT_PATH)
        allowed = client.post(COLLECT_PATH, headers=bearer(SECRET))

    assert_problem(refused, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")
    assert_problem(allowed, status=HTTPStatus.SERVICE_UNAVAILABLE, code="database-unavailable")


def test_answers_only_a_post(stats_client: TestClient) -> None:
    response = stats_client.get(COLLECT_PATH, headers=bearer(SECRET))

    assert response.status_code == HTTPStatus.METHOD_NOT_ALLOWED


def test_stays_out_of_the_openapi_document(stats_client: TestClient) -> None:
    paths = stats_client.get("/openapi.json").json()["paths"]

    assert COLLECT_PATH not in paths
