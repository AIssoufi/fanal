"""Tests of the demo session and of the shared demo account on the routes, on in-memory doubles.

The tests of `test_database.py` open the demo on Postgres, after its seed.
"""

from http import HTTPStatus
from http.cookies import SimpleCookie

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response

from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.domain.demo import DEMO_VISITOR_EMAIL
from tests.api.utils import assert_problem
from tests.application.auth.fakes import FakeServices, FakeUser

DEMO_SESSIONS_PER_HOUR = 10
"""Demo sessions that one IP address may open in an hour."""


def refresh_cookie(response: Response) -> SimpleCookie:
    """Return the refresh cookie that a response sets."""
    [header] = [
        value
        for value in response.headers.get_list("set-cookie")
        if value.startswith(f"{REFRESH_COOKIE_NAME}=")
    ]
    cookie = SimpleCookie()
    cookie.load(header)
    return cookie


@pytest.fixture
def visitor(fakes: FakeServices) -> FakeUser:
    """The shared demo account."""
    return fakes.accounts.add_demo_visitor()


@pytest.fixture
def headers(auth_client: TestClient, visitor: FakeUser) -> dict[str, str]:
    """Header of the access token of a demo session."""
    body = auth_client.post("/auth/demo").json()
    return {"Authorization": f"Bearer {body['access_token']}"}


def test_opens_a_session_of_the_shared_account(
    auth_client: TestClient, fakes: FakeServices, visitor: FakeUser
) -> None:
    response = auth_client.post("/auth/demo")

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert body["access_token"].startswith(f"access:{visitor.id}:")
    assert body["user"] == {
        "id": str(visitor.id),
        "email": DEMO_VISITOR_EMAIL,
        "name": "Visiteur Démo",
        "is_demo": True,
        "has_password": False,
    }
    assert body["workspace"] == {
        "id": str(visitor.workspaces[0][0]),
        "name": "Maison Lumen",
        "role": "editor",
        "requires_review": False,
    }
    morsel = refresh_cookie(response)[REFRESH_COOKIE_NAME]
    assert morsel["httponly"] is True
    assert morsel["max-age"] == ""
    assert fakes.sessions.sessions[0].persistent is False


def test_ignores_a_body(auth_client: TestClient, visitor: FakeUser) -> None:
    response = auth_client.post("/auth/demo", json={"email": "camille@maisonlumen.fr"})

    assert response.json()["user"]["email"] == DEMO_VISITOR_EMAIL


def test_answers_503_before_the_seed_of_the_demo(auth_client: TestClient) -> None:
    response = auth_client.post("/auth/demo")

    assert_problem(response, status=HTTPStatus.SERVICE_UNAVAILABLE, code="demo-unavailable")
    assert response.json()["detail"] == "The demo is not available right now: try again later."
    assert REFRESH_COOKIE_NAME not in response.headers.get("set-cookie", "")


def test_asks_to_wait_after_ten_sessions_from_one_ip(
    auth_client: TestClient, visitor: FakeUser
) -> None:
    for _ in range(DEMO_SESSIONS_PER_HOUR):
        assert auth_client.post("/auth/demo").status_code == HTTPStatus.OK

    response = auth_client.post("/auth/demo")

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")
    assert response.headers["retry-after"] == "3600"


def test_renews_a_demo_session(auth_client: TestClient, visitor: FakeUser) -> None:
    auth_client.post("/auth/demo")

    response = auth_client.post("/auth/refresh")

    assert response.status_code == HTTPStatus.OK
    assert response.json()["user"]["email"] == DEMO_VISITOR_EMAIL
    assert response.json()["user"]["is_demo"] is True


def test_tells_the_profile_of_the_shared_account(
    auth_client: TestClient, headers: dict[str, str]
) -> None:
    response = auth_client.get("/me", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["is_demo"] is True
    assert response.json()["session_started_at"] is not None


@pytest.mark.parametrize("email", ["lea@maisonlumen.fr", "visiteur@example.com"])
def test_keeps_the_address_of_the_shared_account(
    auth_client: TestClient, visitor: FakeUser, headers: dict[str, str], email: str
) -> None:
    response = auth_client.patch("/me", json={"email": email}, headers=headers)

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="demo-account-locked")
    assert visitor.email == DEMO_VISITOR_EMAIL


def test_lets_the_shared_account_change_its_name(
    auth_client: TestClient, visitor: FakeUser, headers: dict[str, str]
) -> None:
    response = auth_client.patch(
        "/me", json={"name": "Léa", "email": DEMO_VISITOR_EMAIL}, headers=headers
    )

    assert response.status_code == HTTPStatus.OK
    assert (response.json()["name"], response.json()["email"]) == ("Léa", DEMO_VISITOR_EMAIL)
    assert response.json()["is_demo"] is True


def test_keeps_the_password_of_the_shared_account(
    auth_client: TestClient, visitor: FakeUser, headers: dict[str, str]
) -> None:
    response = auth_client.post(
        "/me/password",
        json={"current_password": "Lanterne2026", "new_password": "Phare2027"},
        headers=headers,
    )

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="demo-account-locked")
    assert visitor.password_hash is None


def test_sends_no_reset_link_to_the_shared_account(
    auth_client: TestClient, fakes: FakeServices, visitor: FakeUser
) -> None:
    response = auth_client.post("/auth/password-reset", json={"email": DEMO_VISITOR_EMAIL})

    assert response.status_code == HTTPStatus.ACCEPTED
    assert fakes.jobs.jobs == []


def test_answers_503_without_a_database(client: TestClient) -> None:
    response = client.post("/auth/demo")

    assert_problem(response, status=HTTPStatus.SERVICE_UNAVAILABLE, code="database-unavailable")
