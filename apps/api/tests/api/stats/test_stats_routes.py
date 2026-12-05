"""Tests of the route of the statistics, on in-memory doubles.

`tests/adapters/database/test_stats.py` reads the figures on Postgres.
"""

from datetime import UTC, date, datetime
from http import HTTPStatus

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.api.stats.dependencies import get_stats_read_services
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures
from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of
from tests.api.utils import assert_problem
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.posts.fakes import workspace_of
from tests.application.stats.fakes import StatsReadDoubles

LAST_DAY = date(2026, 12, 2)
"""Last day collected at the time of the doubles."""


@pytest.fixture
def doubles(fakes: FakeServices) -> StatsReadDoubles:
    """Doubles of the reading, on the accounts of the doubles of the authentication."""
    return StatsReadDoubles(auth=fakes)


@pytest.fixture
def client(auth_client: TestClient, doubles: StatsReadDoubles) -> TestClient:
    """Client of an application whose reading of the statistics runs on the doubles."""
    app = auth_client.app
    assert isinstance(app, FastAPI)
    app.dependency_overrides[get_stats_read_services] = lambda: doubles.services
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices, doubles: StatsReadDoubles) -> FakeUser:
    """Camille Roux, admin of Maison Lumen, with a LinkedIn page that published on December 1."""
    user = fakes.accounts.add_user(email="camille@maisonlumen.fr")
    doubles.stats.networks[workspace_of(user)] = [Network.LINKEDIN]
    doubles.stats.publish(
        workspace_of(user),
        network=Network.LINKEDIN,
        published_at=datetime(2026, 12, 1, 9, 0, tzinfo=UTC),
        title="Coulisses de l’atelier",
        figures={date(2026, 12, 1): DailyFigures(480, 25), LAST_DAY: DailyFigures(240, 12)},
    )
    return user


def test_reads_thirty_days_by_default(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    response = client.get("/stats", headers=headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    [top] = body.pop("top_posts")
    assert body == {
        "period": "30d",
        "start": "2026-11-03",
        "end": "2026-12-02",
        "granularity": "week",
        "posts": 1,
        "accounts": 1,
        "impressions": 720,
        "interactions": 37,
        "chart": [
            {"start": "2026-11-03", "end": "2026-11-08", "interactions": 0},
            {"start": "2026-11-09", "end": "2026-11-15", "interactions": 0},
            {"start": "2026-11-16", "end": "2026-11-22", "interactions": 0},
            {"start": "2026-11-23", "end": "2026-11-29", "interactions": 0},
            {"start": "2026-11-30", "end": "2026-12-02", "interactions": 37},
        ],
        "networks": [{"network": "linkedin", "posts": 1, "impressions": 720, "interactions": 37}],
    }
    assert top == {
        "post_id": top["post_id"],
        "title": "Coulisses de l’atelier",
        "body": "Texte de Coulisses de l’atelier",
        "network": "linkedin",
        "published_at": "2026-12-01T09:00:00Z",
        "interactions": 37,
    }


@pytest.mark.parametrize(
    ("period", "start", "bars"), [("7d", "2026-11-26", 7), ("90d", "2026-09-04", 14)]
)
def test_reads_the_period_asked(
    client: TestClient,
    fakes: FakeServices,
    camille: FakeUser,
    period: str,
    start: str,
    bars: int,
) -> None:
    response = client.get("/stats", params={"period": period}, headers=headers_of(fakes, camille))

    body = response.json()
    assert (body["period"], body["start"], len(body["chart"])) == (period, start, bars)
    assert body["granularity"] == ("day" if period == "7d" else "week")


@pytest.mark.parametrize("period", ["30", "1y", "", "30D"])
def test_refuses_an_unknown_period(
    client: TestClient, fakes: FakeServices, camille: FakeUser, period: str
) -> None:
    response = client.get("/stats", params={"period": period}, headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_a_viewer_reads_the_statistics(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    viewer = fakes.accounts.add_user(email="paul@maisonlumen.fr", workspace=None)
    viewer.workspaces.append((workspace_of(camille), "Maison Lumen", Role.VIEWER))

    response = client.get("/stats", headers=headers_of(fakes, viewer))

    assert response.json()["interactions"] == 37


def test_refuses_a_caller_without_workspace(client: TestClient, fakes: FakeServices) -> None:
    alone = fakes.accounts.add_user(email="sam@example.fr", workspace=None)

    response = client.get("/stats", headers=headers_of(fakes, alone))

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="no-workspace")


def test_needs_an_access_token(client: TestClient) -> None:
    response = client.get("/stats")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")
