"""Tests of the route of the hashtags of the team, on in-memory doubles.

The tests of `tests/api/posts/test_database.py` run it on Postgres.
"""

from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of, member_headers
from tests.api.utils import assert_problem
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import FakePostServices, workspace_of


@pytest.fixture
def tagged(post_fakes: FakePostServices, camille: FakeUser) -> None:
    """Three posts of Maison Lumen: two use #artisanat, one #luminaire."""
    for body in ("#artisanat #luminaire", "#artisanat", "Sans hashtag"):
        post_fakes.posts.add_post(
            workspace_id=workspace_of(camille), author=camille, body=body, updated_at=START
        )


@pytest.mark.usefixtures("tagged")
def test_lists_the_hashtags_of_the_team(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/hashtags", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "items": [{"tag": "#artisanat", "uses": 2}, {"tag": "#luminaire", "uses": 1}]
    }


@pytest.mark.usefixtures("tagged")
def test_returns_at_most_the_limit(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/hashtags", params={"limit": 1}, headers=headers)

    assert response.json() == {"items": [{"tag": "#artisanat", "uses": 2}]}


@pytest.mark.usefixtures("tagged")
def test_a_viewer_reads_the_hashtags(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    headers = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    assert len(client.get("/hashtags", headers=headers).json()["items"]) == 2


@pytest.mark.usefixtures("tagged")
def test_hides_the_hashtags_of_another_workspace(client: TestClient, fakes: FakeServices) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.get("/hashtags", headers=headers_of(fakes, other))

    assert response.json() == {"items": []}


@pytest.mark.parametrize("limit", ["0", "101", "six"])
def test_refuses_a_limit_out_of_range(
    client: TestClient, headers: dict[str, str], limit: str
) -> None:
    response = client.get("/hashtags", params={"limit": limit}, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_needs_an_access_token(client: TestClient) -> None:
    response = client.get("/hashtags")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")
