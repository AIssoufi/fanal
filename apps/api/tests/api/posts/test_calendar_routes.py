"""Tests of the route of the calendar, on in-memory doubles.

The tests of `tests/api/posts/test_database.py` run it on Postgres.
"""

from datetime import timedelta
from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from fanal.domain.posts import PostStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of, member_headers, utc_text
from tests.api.utils import assert_problem
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import FakePostServices, FakeSocialAccount, workspace_of

WEEK = {"from": utc_text(START), "to": utc_text(START + timedelta(days=7))}
"""Query of the week from the start of the doubles."""


@pytest.fixture
def planned(post_fakes: FakePostServices, camille: FakeUser, tiktok: FakeSocialAccount) -> None:
    """Posts of Maison Lumen: two in the week, on TikTok and on X, one after it, one without a
    date."""
    workspace_id = workspace_of(camille)
    x = post_fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    for title, scheduled_at, account in (
        ("Mercredi", START + timedelta(days=5), x),
        ("Jeudi", START, tiktok),
        ("Plus tard", START + timedelta(days=7), tiktok),
        ("Sans date", None, tiktok),
    ):
        post_fakes.posts.add_post(
            workspace_id=workspace_id,
            author=camille,
            title=title,
            status=PostStatus.SCHEDULED,
            scheduled_at=scheduled_at,
            accounts=[account],
            updated_at=START,
        )


def titles_of(response_json: dict[str, list[dict[str, str]]]) -> list[str]:
    """Return the titles of the posts of a list, in their order."""
    return [post["title"] for post in response_json["items"]]


@pytest.mark.usefixtures("planned")
def test_lists_the_posts_of_the_period(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/calendar", params=WEEK, headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert titles_of(response.json()) == ["Jeudi", "Mercredi"]
    first = response.json()["items"][0]
    assert first["scheduled_at"] == utc_text(START)
    assert first["status"] == "scheduled"
    assert [target["network"] for target in first["targets"]] == ["tiktok"]


@pytest.mark.usefixtures("planned")
def test_reads_a_period_given_with_an_offset(client: TestClient, headers: dict[str, str]) -> None:
    params = {"from": "2026-12-03T10:00:00+01:00", "to": "2026-12-03T10:00:01+01:00"}

    response = client.get("/calendar", params=params, headers=headers)

    assert titles_of(response.json()) == ["Jeudi"]


@pytest.mark.usefixtures("planned")
@pytest.mark.parametrize(
    ("networks", "expected"),
    [
        (["x"], ["Mercredi"]),
        (["tiktok", "x"], ["Jeudi", "Mercredi"]),
        (["facebook"], []),
    ],
)
def test_keeps_the_posts_of_the_networks_asked(
    client: TestClient, headers: dict[str, str], networks: list[str], expected: list[str]
) -> None:
    response = client.get("/calendar", params={**WEEK, "networks": networks}, headers=headers)

    assert titles_of(response.json()) == expected


@pytest.mark.usefixtures("planned")
def test_a_viewer_reads_the_calendar(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    headers = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    assert titles_of(client.get("/calendar", params=WEEK, headers=headers).json()) == [
        "Jeudi",
        "Mercredi",
    ]


@pytest.mark.usefixtures("planned")
def test_hides_the_posts_of_another_workspace(client: TestClient, fakes: FakeServices) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.get("/calendar", params=WEEK, headers=headers_of(fakes, other))

    assert response.json() == {"items": []}


@pytest.mark.parametrize(
    ("params", "field", "code"),
    [
        ({"to": WEEK["to"]}, "query.from", "missing"),
        ({"from": WEEK["from"]}, "query.to", "missing"),
        ({**WEEK, "from": "2026-12-03T09:00:00"}, "query.from", "timezone_aware"),
        ({**WEEK, "to": "demain"}, "query.to", "datetime_from_date_parsing"),
        ({**WEEK, "networks": ["instagram"]}, "query.networks.0", "enum"),
        ({"from": WEEK["to"], "to": WEEK["from"]}, "query.to", "period_order"),
        ({"from": WEEK["from"], "to": WEEK["from"]}, "query.to", "period_order"),
        (
            {"from": WEEK["from"], "to": utc_text(START + timedelta(days=62, seconds=1))},
            "query.to",
            "period_too_long",
        ),
    ],
)
def test_refuses_a_period_it_cannot_read(
    client: TestClient, headers: dict[str, str], params: dict[str, str], field: str, code: str
) -> None:
    response = client.get("/calendar", params=params, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(issue["field"], issue["code"]) for issue in response.json()["errors"]] == [
        (field, code)
    ]


def test_reads_a_period_of_62_days(client: TestClient, headers: dict[str, str]) -> None:
    params = {"from": WEEK["from"], "to": utc_text(START + timedelta(days=62))}

    assert client.get("/calendar", params=params, headers=headers).status_code == HTTPStatus.OK


def test_needs_an_access_token(client: TestClient) -> None:
    response = client.get("/calendar", params=WEEK)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")
