"""Tests of the authentication routes on in-memory doubles: bodies, cookie and problems.

The tests of `test_database.py` run the same routes on Postgres.
"""

from collections.abc import Iterator
from http import HTTPStatus
from http.cookies import SimpleCookie

import pytest
from fastapi.testclient import TestClient
from httpx2 import Response

from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.auth.dependencies import get_auth_services
from fanal.api.problems import PROBLEM_MEDIA_TYPE, PROBLEM_TYPE_BASE
from fanal.application.auth.sessions import hash_refresh_token
from fanal.main import create_app
from fanal.settings import Settings
from tests.application.auth.fakes import PASSWORD, FakeServices

BASE_URL = "https://testserver"
"""Address of the API in the tests: HTTPS, or the client would not send the `Secure` cookie."""

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

SIGNUP = {
    "name": "Camille Roux",
    "email": EMAIL,
    "password": PASSWORD,
    "workspace_name": "Maison Lumen",
}
"""Body of a valid sign-up."""

WEAK_PASSWORD = "".join(c for c in PASSWORD.lower() if not c.isdigit())
"""The password of the tests without its digits nor its capital: "lanterne"."""

THIRTY_DAYS = 30 * 24 * 60 * 60
"""Lifetime of the cookie of a session that outlives the browser, in seconds."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, without any account."""
    return FakeServices()


@pytest.fixture
def auth_client(settings: Settings, fakes: FakeServices) -> Iterator[TestClient]:
    """Client of an application whose use cases run on the doubles."""
    app = create_app(settings)
    app.dependency_overrides[get_auth_services] = lambda: fakes.services
    with TestClient(app, base_url=BASE_URL) as client:
        yield client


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


def sign_up(client: TestClient, **changes: str) -> Response:
    """Send a sign-up, valid unless `changes` says otherwise."""
    return client.post("/auth/signup", json={**SIGNUP, **changes})


def assert_problem(response: Response, *, status: HTTPStatus, code: str) -> None:
    """Check that a response is the problem `code`, with its status."""
    assert response.status_code == status
    assert response.headers["content-type"] == PROBLEM_MEDIA_TYPE
    assert response.json()["type"] == f"{PROBLEM_TYPE_BASE}{code}"
    assert response.json()["status"] == status


def test_signs_up_and_answers_the_session(auth_client: TestClient, fakes: FakeServices) -> None:
    response = sign_up(auth_client)

    assert response.status_code == HTTPStatus.CREATED
    user = fakes.accounts.users[EMAIL]
    body = response.json()
    assert (body["token_type"], body["expires_in"]) == ("bearer", 900)
    assert body["access_token"].startswith(f"access:{user.id}:")
    assert body["user"] == {"id": str(user.id), "email": EMAIL, "name": "Camille Roux"}
    assert body["workspace"] == {
        "id": str(user.workspaces[0][0]),
        "name": "Maison Lumen",
        "role": "admin",
    }


def test_sets_a_refresh_cookie_out_of_reach_of_scripts(
    auth_client: TestClient, fakes: FakeServices
) -> None:
    response = sign_up(auth_client)

    morsel = refresh_cookie(response)[REFRESH_COOKIE_NAME]
    assert hash_refresh_token(morsel.value) == fakes.sessions.sessions[0].token_hash
    assert morsel["httponly"] is True
    assert morsel["secure"] is True
    assert morsel["samesite"].lower() == "lax"
    assert morsel["path"] == "/auth"
    assert morsel["max-age"] == ""  # a sign-up session ends with the browser
    assert morsel.value not in response.text


@pytest.mark.parametrize(
    ("changes", "field", "code"),
    [
        ({"password": "lanterne"}, "password", "password_rules"),
        ({"password": "Lanterne"}, "password", "password_rules"),
        ({"password": "Phare1"}, "password", "string_too_short"),
        ({"password": "A1" + "x" * 255}, "password", "string_too_long"),
        ({"email": "camille@maisonlumen"}, "email", "incomplete_email"),
        ({"email": "x" * 321}, "email", "string_too_long"),
        ({"name": "   "}, "name", "blank_name"),
        ({"name": ""}, "name", "string_too_short"),
        ({"workspace_name": " "}, "workspace_name", "blank_name"),
        ({"workspace_name": "x" * 121}, "workspace_name", "string_too_long"),
    ],
)
def test_refuses_a_sign_up_that_breaks_a_rule(
    auth_client: TestClient,
    fakes: FakeServices,
    changes: dict[str, str],
    field: str,
    code: str,
) -> None:
    response = sign_up(auth_client, **changes)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(e["field"], e["code"]) for e in response.json()["errors"]] == [(field, code)]
    assert fakes.accounts.users == {}


def test_names_the_broken_password_rules_without_echoing_the_password(
    auth_client: TestClient,
) -> None:
    weak = WEAK_PASSWORD
    response = sign_up(auth_client, password=weak)

    [error] = response.json()["errors"]
    assert error["message"] == "The password breaks these rules: digit, capital."
    assert weak not in response.text


def test_lists_every_missing_field(auth_client: TestClient) -> None:
    response = auth_client.post("/auth/signup", json={})

    errors = {(e["field"], e["code"]) for e in response.json()["errors"]}
    assert errors == {
        ("name", "missing"),
        ("email", "missing"),
        ("password", "missing"),
        ("workspace_name", "missing"),
    }


def test_trims_the_names_and_lowers_the_address(
    auth_client: TestClient, fakes: FakeServices
) -> None:
    response = sign_up(
        auth_client, name="  Camille Roux ", email=" Camille@MaisonLumen.fr", workspace_name=" ML "
    )

    assert response.json()["user"]["name"] == "Camille Roux"
    assert response.json()["workspace"]["name"] == "ML"
    assert list(fakes.accounts.users) == [EMAIL]


def test_refuses_an_address_already_used(auth_client: TestClient, fakes: FakeServices) -> None:
    fakes.accounts.add_user(email=EMAIL)

    response = sign_up(auth_client)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="email-taken")
    assert REFRESH_COOKIE_NAME not in response.headers.get("set-cookie", "")


def test_asks_to_wait_after_too_many_sign_ups(auth_client: TestClient) -> None:
    for index in range(5):
        assert sign_up(auth_client, email=f"user{index}@lumen.fr").status_code == 201

    response = sign_up(auth_client, email="late@lumen.fr")

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")
    assert response.headers["retry-after"] == "3600"
    assert response.json()["detail"] == "Too many attempts: try again in 3600 seconds."


@pytest.mark.parametrize(("remember", "max_age"), [(True, str(THIRTY_DAYS)), (False, "")])
def test_signs_in_and_keeps_the_cookie_as_asked(
    auth_client: TestClient, fakes: FakeServices, remember: bool, max_age: str
) -> None:
    fakes.accounts.add_user(email=EMAIL)

    response = auth_client.post(
        "/auth/login", json={"email": EMAIL, "password": PASSWORD, "remember": remember}
    )

    assert response.status_code == HTTPStatus.OK
    assert response.json()["user"]["email"] == EMAIL
    assert refresh_cookie(response)[REFRESH_COOKIE_NAME]["max-age"] == max_age
    assert fakes.sessions.sessions[0].persistent is remember


def test_signs_in_for_the_browser_only_by_default(
    auth_client: TestClient, fakes: FakeServices
) -> None:
    fakes.accounts.add_user(email=EMAIL)

    auth_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})

    assert fakes.sessions.sessions[0].persistent is False


@pytest.mark.parametrize(
    "body",
    [
        {"email": EMAIL, "password": "wrong"},
        {"email": "nobody@maisonlumen.fr", "password": PASSWORD},
    ],
)
def test_refuses_wrong_credentials_alike(
    auth_client: TestClient, fakes: FakeServices, body: dict[str, str]
) -> None:
    fakes.accounts.add_user(email=EMAIL)

    response = auth_client.post("/auth/login", json=body)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-credentials")
    assert response.json()["title"] == "Wrong e-mail address or password"


@pytest.mark.parametrize(
    "body",
    [
        {"email": EMAIL},
        {"email": EMAIL, "password": ""},
        {"email": EMAIL, "password": "x" * 257},
        {"email": "x" * 321, "password": PASSWORD},
        {"email": EMAIL, "password": PASSWORD, "remember": "often"},
    ],
)
def test_refuses_a_malformed_sign_in(auth_client: TestClient, body: dict[str, object]) -> None:
    response = auth_client.post("/auth/login", json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_refuses_an_account_without_workspace(auth_client: TestClient, fakes: FakeServices) -> None:
    fakes.accounts.add_user(email=EMAIL, workspace=None)

    response = auth_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="no-workspace")


def test_asks_to_wait_after_five_failures(auth_client: TestClient, fakes: FakeServices) -> None:
    fakes.accounts.add_user(email=EMAIL)
    for _ in range(5):
        auth_client.post("/auth/login", json={"email": EMAIL, "password": "wrong"})

    response = auth_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")
    assert response.headers["retry-after"] == "900"


def test_renews_the_session_of_the_cookie(auth_client: TestClient, fakes: FakeServices) -> None:
    first = refresh_cookie(sign_up(auth_client))[REFRESH_COOKIE_NAME].value

    response = auth_client.post("/auth/refresh")

    assert response.status_code == HTTPStatus.OK
    assert response.json()["user"]["email"] == EMAIL
    renewed = refresh_cookie(response)[REFRESH_COOKIE_NAME].value
    assert renewed != first
    assert auth_client.cookies[REFRESH_COOKIE_NAME] == renewed
    assert len(fakes.sessions.valid()) == 1


def test_refuses_a_renewal_without_cookie_and_drops_it(auth_client: TestClient) -> None:
    response = auth_client.post("/auth/refresh")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-session")
    morsel = refresh_cookie(response)[REFRESH_COOKIE_NAME]
    assert morsel.value == ""
    assert morsel["max-age"] == "0"
    assert morsel["path"] == "/auth"


def test_closes_every_session_when_a_replaced_cookie_comes_back(
    auth_client: TestClient, fakes: FakeServices
) -> None:
    stolen = refresh_cookie(sign_up(auth_client))[REFRESH_COOKIE_NAME].value
    auth_client.post("/auth/refresh")

    auth_client.cookies.clear()
    response = auth_client.post(
        "/auth/refresh", headers={"cookie": f"{REFRESH_COOKIE_NAME}={stolen}"}
    )

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-session")
    assert fakes.sessions.valid() == []


def test_signs_out_and_drops_the_cookie(auth_client: TestClient, fakes: FakeServices) -> None:
    sign_up(auth_client)

    response = auth_client.post("/auth/logout")

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert response.content == b""
    assert refresh_cookie(response)[REFRESH_COOKIE_NAME]["max-age"] == "0"
    assert fakes.sessions.valid() == []
    assert auth_client.post("/auth/refresh").status_code == HTTPStatus.UNAUTHORIZED


def test_signs_out_without_a_session_alike(auth_client: TestClient) -> None:
    response = auth_client.post("/auth/logout")

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert refresh_cookie(response)[REFRESH_COOKIE_NAME]["max-age"] == "0"


@pytest.mark.parametrize(
    ("route", "body"),
    [
        ("/auth/signup", SIGNUP),
        ("/auth/login", {"email": EMAIL, "password": PASSWORD}),
        ("/auth/refresh", None),
        ("/auth/logout", None),
    ],
)
def test_answers_503_without_a_database(
    client: TestClient, route: str, body: dict[str, str] | None
) -> None:
    response = client.post(route, json=body)

    assert_problem(response, status=HTTPStatus.SERVICE_UNAVAILABLE, code="database-unavailable")
