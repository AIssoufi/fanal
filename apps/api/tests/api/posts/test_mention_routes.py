"""Tests of the route of the accounts to mention, on in-memory doubles.

The tests of `tests/api/posts/test_database.py` run it on Postgres.
"""

from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of, member_headers
from tests.api.utils import assert_problem
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.posts.fakes import FakePostServices

LYON = {"name": "Ville de Lyon", "handle": "@villedelyon", "network": "x"}
GARNIER = {"name": "Paul Garnier", "handle": "@paulgarnier", "network": "linkedin"}


def test_lists_the_directory_without_a_search(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/mentions", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert [account["handle"] for account in response.json()["items"]] == [
        "@atelierverriers",
        "@villedelyon",
        "@maisonobjet",
        "@paulgarnier",
    ]


@pytest.mark.parametrize("query", ["lyon", "@VILLE", "  de lyon "])
def test_searches_the_name_or_the_handle(
    client: TestClient, headers: dict[str, str], query: str
) -> None:
    response = client.get("/mentions", params={"q": query}, headers=headers)

    assert response.json() == {"items": [LYON]}


def test_returns_at_most_the_limit(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/mentions", params={"q": "a", "limit": 1}, headers=headers)

    assert len(response.json()["items"]) == 1


def test_answers_no_account_for_an_unknown_name(
    client: TestClient, headers: dict[str, str]
) -> None:
    response = client.get("/mentions", params={"q": "Inconnu"}, headers=headers)

    assert response.json() == {"items": []}


def test_a_viewer_searches_too(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    headers = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    response = client.get("/mentions", params={"q": "garnier"}, headers=headers)

    assert response.json() == {"items": [GARNIER]}


def test_refuses_a_caller_without_workspace(client: TestClient, fakes: FakeServices) -> None:
    alone = fakes.accounts.add_user(email="sam@example.fr", workspace=None)

    response = client.get("/mentions", headers=headers_of(fakes, alone))

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="no-workspace")


@pytest.mark.parametrize("params", [{"limit": "0"}, {"limit": "101"}, {"q": "a" * 101}])
def test_refuses_a_request_out_of_range(
    client: TestClient, headers: dict[str, str], params: dict[str, str]
) -> None:
    response = client.get("/mentions", params=params, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_takes_a_query_of_the_longest_length(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/mentions", params={"q": "a" * 100}, headers=headers)

    assert response.json() == {"items": []}


def test_needs_an_access_token(client: TestClient) -> None:
    response = client.get("/mentions")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")
