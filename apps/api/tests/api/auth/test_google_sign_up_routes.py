"""Tests of the routes of the step of the sign-up with Google, on in-memory doubles: the address
that the cookie keeps, the account created from it, and each refusal."""

from datetime import timedelta
from http import HTTPStatus
from http.cookies import SimpleCookie
from urllib.parse import urlsplit

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response

from fanal.adapters.security.sign_in_seal import JwtSignUpSeal
from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.auth.dependencies import get_sign_up_seal
from fanal.api.auth.google_redirects import SIGN_UP_COOKIE_NAME
from fanal.application.auth.ports import PendingGoogleSignUp
from fanal.domain.oauth import SIGN_UP_LIFETIME
from fanal.domain.sessions import PERSISTENT_SESSION_LIFETIME
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import FakeServices
from tests.application.auth.google_fakes import SEAL_SECRET

ROUTE = "/auth/google/signup"
"""Route of the step of the sign-up."""

EMAIL = "jade.morel@gmail.com"
"""Address that Google verified, without an account of Fanal."""

BODY = {"workspace_name": "Atelier Morel", "accept_terms": True}
"""What the step sends when Google gave a name."""

SEAL = JwtSignUpSeal(secret=SEAL_SECRET)
"""Seal of the API of the tests."""

COOKIE_DOMAIN = f"{urlsplit(BASE_URL).hostname}.local"
"""Domain under which the client of the tests keeps the cookies of the API: the cookie jar of
Python adds `.local` to a host without a dot, as for those that the API sets."""


@pytest.fixture
def client(auth_client: TestClient) -> TestClient:
    """Client of an application whose sign-ups with Google use the seal of the tests."""
    app = auth_client.app
    assert isinstance(app, FastAPI)
    app.dependency_overrides[get_sign_up_seal] = lambda: SEAL
    return auth_client


def keep_sign_up(
    client: TestClient,
    fakes: FakeServices,
    *,
    email: str = EMAIL,
    name: str | None = "Jade Morel",
    persistent: bool = False,
) -> None:
    """Give the browser the cookie that the end of a sign-in with Google sets, for Jade unless
    another address is given."""
    pending = PendingGoogleSignUp(
        email=email,
        name=name,
        persistent=persistent,
        expires_at=fakes.clock.now() + SIGN_UP_LIFETIME,
    )
    client.cookies.set(SIGN_UP_COOKIE_NAME, SEAL.seal(pending), domain=COOKIE_DOMAIN, path=ROUTE)


def cookie_of(response: Response, name: str) -> SimpleCookie:
    """Return the cookie of a name that a response sets."""
    [header] = [
        value for value in response.headers.get_list("set-cookie") if value.startswith(f"{name}=")
    ]
    cookie = SimpleCookie()
    cookie.load(header)
    return cookie


def issues_of(response: Response) -> list[tuple[str, str]]:
    """Return the field and the code of each issue of a 422."""
    return [(issue["field"], issue["code"]) for issue in response.json()["errors"]]


def test_reads_the_address_and_the_name_of_google(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes)

    response = client.get(ROUTE)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {"email": EMAIL, "name": "Jade Morel"}
    assert "set-cookie" not in response.headers


def test_reads_an_address_without_a_name(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes, name=None)

    response = client.get(ROUTE)

    assert response.json() == {"email": EMAIL, "name": None}


def test_reads_without_a_database_nor_google(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes)

    response = client.get(ROUTE)

    assert response.status_code == HTTPStatus.OK


def test_tells_that_a_read_without_the_cookie_expired(client: TestClient) -> None:
    response = client.get(ROUTE)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="google-sign-up-expired")
    assert cookie_of(response, SIGN_UP_COOKIE_NAME)[SIGN_UP_COOKIE_NAME]["max-age"] == "0"


def test_tells_that_a_late_read_expired(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes)
    fakes.clock.advance(SIGN_UP_LIFETIME)

    response = client.get(ROUTE)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="google-sign-up-expired")


def test_tells_that_a_changed_cookie_expired(client: TestClient) -> None:
    client.cookies.set(SIGN_UP_COOKIE_NAME, "not-a-seal", domain=COOKIE_DOMAIN, path=ROUTE)

    response = client.get(ROUTE)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="google-sign-up-expired")


def test_creates_the_account_and_opens_its_session(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes)

    response = client.post(ROUTE, json=BODY)

    assert response.status_code == HTTPStatus.CREATED
    body = response.json()
    assert body["user"]["email"] == EMAIL
    assert body["user"]["name"] == "Jade Morel"
    assert body["user"]["is_demo"] is False
    assert body["user"]["has_password"] is False
    assert body["workspace"]["name"] == "Atelier Morel"
    assert body["workspace"]["role"] == "admin"
    assert body["access_token"]
    refresh = cookie_of(response, REFRESH_COOKIE_NAME)[REFRESH_COOKIE_NAME]
    assert refresh["path"] == "/auth"
    assert not refresh["max-age"]
    sign_up = cookie_of(response, SIGN_UP_COOKIE_NAME)[SIGN_UP_COOKIE_NAME]
    assert sign_up["max-age"] == "0"
    assert sign_up["path"] == ROUTE
    assert fakes.accounts.users[EMAIL].password_hash is None


def test_keeps_the_session_when_the_user_chose_to_stay_signed_in(
    client: TestClient, fakes: FakeServices
) -> None:
    keep_sign_up(client, fakes, persistent=True)

    response = client.post(ROUTE, json=BODY)

    refresh = cookie_of(response, REFRESH_COOKIE_NAME)[REFRESH_COOKIE_NAME]
    assert refresh["max-age"] == str(int(PERSISTENT_SESSION_LIFETIME.total_seconds()))


def test_renews_the_session_that_the_sign_up_opened(
    client: TestClient, fakes: FakeServices
) -> None:
    keep_sign_up(client, fakes)
    client.post(ROUTE, json=BODY)

    response = client.post("/auth/refresh")

    assert response.status_code == HTTPStatus.OK
    assert response.json()["user"]["email"] == EMAIL


def test_serves_the_cookie_once(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes)
    client.post(ROUTE, json=BODY)

    response = client.post(ROUTE, json=BODY)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="google-sign-up-expired")
    assert len(fakes.accounts.users) == 1


def test_takes_the_name_typed_when_google_gave_none(
    client: TestClient, fakes: FakeServices
) -> None:
    keep_sign_up(client, fakes, name=None)

    response = client.post(ROUTE, json={**BODY, "name": "  Jade Morel  "})

    assert response.status_code == HTTPStatus.CREATED
    assert response.json()["user"]["name"] == "Jade Morel"


def test_asks_for_a_name_when_google_gave_none(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes, name=None)

    response = client.post(ROUTE, json=BODY)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert issues_of(response) == [("name", "blank_name")]
    assert fakes.accounts.users == {}


@pytest.mark.parametrize(
    ("body", "issues"),
    [
        ({"workspace_name": "Atelier Morel"}, [("accept_terms", "terms_not_accepted")]),
        ({**BODY, "accept_terms": False}, [("accept_terms", "terms_not_accepted")]),
        ({**BODY, "accept_terms": None}, [("accept_terms", "terms_not_accepted")]),
        ({**BODY, "accept_terms": "true"}, [("accept_terms", "terms_not_accepted")]),
        ({**BODY, "accept_terms": 1}, [("accept_terms", "terms_not_accepted")]),
        ({**BODY, "workspace_name": "   "}, [("workspace_name", "blank_name")]),
        ({**BODY, "workspace_name": ""}, [("workspace_name", "string_too_short")]),
        ({**BODY, "workspace_name": "M" * 121}, [("workspace_name", "string_too_long")]),
        ({"accept_terms": True}, [("workspace_name", "missing")]),
        ({**BODY, "name": "   "}, [("name", "blank_name")]),
        ({**BODY, "name": "J" * 121}, [("name", "string_too_long")]),
    ],
)
def test_refuses_a_body_that_breaks_a_rule(
    client: TestClient,
    fakes: FakeServices,
    body: dict[str, object],
    issues: list[tuple[str, str]],
) -> None:
    keep_sign_up(client, fakes)

    response = client.post(ROUTE, json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert issues_of(response) == issues
    assert fakes.accounts.users == {}
    assert fakes.attempts.attempts == []


def test_tells_that_a_sign_up_without_the_cookie_expired(
    client: TestClient, fakes: FakeServices
) -> None:
    response = client.post(ROUTE, json=BODY)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="google-sign-up-expired")
    assert cookie_of(response, SIGN_UP_COOKIE_NAME)[SIGN_UP_COOKIE_NAME]["max-age"] == "0"
    assert fakes.accounts.users == {}


def test_tells_an_address_that_an_account_took_meanwhile(
    client: TestClient, fakes: FakeServices
) -> None:
    keep_sign_up(client, fakes)
    fakes.accounts.add_user(email=EMAIL)

    response = client.post(ROUTE, json=BODY)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="email-taken")
    assert REFRESH_COOKIE_NAME not in response.headers.get("set-cookie", "")


def test_limits_the_sign_ups_of_an_ip_address(client: TestClient, fakes: FakeServices) -> None:
    for index in range(5):
        keep_sign_up(client, fakes, email=f"user{index}@gmail.com")
        assert client.post(ROUTE, json=BODY).status_code == HTTPStatus.CREATED
        fakes.clock.advance(timedelta(minutes=10))
    keep_sign_up(client, fakes)

    response = client.post(ROUTE, json=BODY)

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")
    assert response.headers["retry-after"] == str(int(timedelta(minutes=10).total_seconds()))
    assert EMAIL not in fakes.accounts.users


def test_counts_the_sign_up_of_the_ip_address(client: TestClient, fakes: FakeServices) -> None:
    keep_sign_up(client, fakes)

    client.post(ROUTE, json=BODY)

    assert len(fakes.attempts.attempts) == 1
