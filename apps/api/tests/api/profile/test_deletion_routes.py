"""Tests of the routes of the deletion of an account, on in-memory doubles and a Google of the
tests: the bodies, the problems, the cookies, and the way to Google and back.

`test_deletion_database.py` runs them on Postgres.
"""

from datetime import timedelta
from http import HTTPStatus

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response

from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.auth.dependencies import get_google_services
from fanal.api.auth.google_redirects import DELETION_COOKIE_NAME, GOOGLE_COOKIE_NAME
from fanal.api.profile.dependencies import get_deletion_services
from fanal.settings import Settings
from tests.api.auth.test_google_routes import come_back, cookie_of
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, FakeServices, FakeUser
from tests.application.auth.google_fakes import (
    CAMILLE,
    GOOGLE_PAGE,
    JADE,
    FakeGoogle,
    google_services_of,
    query_of,
)
from tests.application.profile.fakes import (
    InMemoryDepartures,
    add_colleague,
    deletion_services_of,
)

WEB_APP_URL = "https://fanal.test"
"""Address of the web app of the tests."""

CODE = "4/0AeaYSHB-code"
"""Code that Google sends back."""

WRONG_PASSWORD = "Wrong2026"  # noqa: S105 (password of the tests)
"""A password that follows the rules but is not the one of the account."""


@pytest.fixture
def settings(settings: Settings) -> Settings:
    """Settings of a test, with the address of the web app of the tests."""
    settings.web_app_url = WEB_APP_URL
    return settings


@pytest.fixture
def google() -> FakeGoogle:
    """Google of the tests, which gives the identity of Camille for any code."""
    return FakeGoogle()


@pytest.fixture
def departures(fakes: FakeServices) -> InMemoryDepartures:
    """What the deletions of the test remove."""
    return InMemoryDepartures(accounts=fakes.accounts)


@pytest.fixture
def app(auth_client: TestClient) -> FastAPI:
    """Application of the client."""
    assert isinstance(auth_client.app, FastAPI)
    return auth_client.app


@pytest.fixture
def client(
    auth_client: TestClient,
    app: FastAPI,
    fakes: FakeServices,
    google: FakeGoogle,
    departures: InMemoryDepartures,
) -> TestClient:
    """Client of an application whose deletions run on the doubles."""
    app.dependency_overrides[get_deletion_services] = lambda: deletion_services_of(
        fakes=fakes, departures=departures
    )
    app.dependency_overrides[get_google_services] = lambda: google_services_of(
        google=google, fakes=fakes
    )
    return auth_client


@pytest.fixture
def user(fakes: FakeServices) -> FakeUser:
    """Camille Roux, alone in Maison Lumen, at the address of their Google account."""
    return fakes.accounts.add_user(email=CAMILLE.email)


@pytest.fixture
def headers(client: TestClient, user: FakeUser) -> dict[str, str]:
    """Header of the access token of a session of Camille Roux."""
    body = client.post("/auth/login", json={"email": user.email, "password": PASSWORD}).json()
    return {"Authorization": f"Bearer {body['access_token']}"}


def go_to_google(client: TestClient, headers: dict[str, str]) -> Response:
    """Press "Continuer avec Google" in the dialog of the deletion."""
    return client.post("/me/deletion/google", headers=headers)


def state_of(response: Response) -> str:
    """Return the state of the page of Google that a start answers."""
    return query_of(response.json()["authorize_url"])["state"]


def prove(client: TestClient, headers: dict[str, str]) -> Response:
    """Go to Google from the dialog, then come back with a code."""
    return come_back(client, state=state_of(go_to_google(client, headers)), code=CODE)


def delete(client: TestClient, headers: dict[str, str], *, password: str | None = None) -> Response:
    """Press "Supprimer définitivement"."""
    return client.post("/me/deletion", headers=headers, json={"password": password})


def dropped_cookies_of(response: Response) -> dict[str, str]:
    """Return the path of each cookie that a response asks the browser to drop, by name."""
    names = [value.split("=", 1)[0] for value in response.headers.get_list("set-cookie")]
    cookies = {name: cookie_of(response, name)[name] for name in names}
    return {name: cookie["path"] for name, cookie in cookies.items() if cookie["max-age"] == "0"}


def test_tells_what_the_deletion_removes(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/me/deletion", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "workspace_name": "Maison Lumen",
        "other_members": 0,
        "is_only_admin": False,
    }


def test_tells_the_only_admin_of_a_team(
    client: TestClient, headers: dict[str, str], fakes: FakeServices, user: FakeUser
) -> None:
    add_colleague(fakes, of=user, email="hugo@maisonlumen.fr")
    add_colleague(fakes, of=user, email="lea@maisonlumen.fr")

    response = client.get("/me/deletion", headers=headers)

    assert response.json() == {
        "workspace_name": "Maison Lumen",
        "other_members": 2,
        "is_only_admin": True,
    }


@pytest.mark.parametrize(
    ("method", "path"),
    [("GET", "/me/deletion"), ("POST", "/me/deletion"), ("POST", "/me/deletion/google")],
)
def test_needs_an_access_token(client: TestClient, user: FakeUser, method: str, path: str) -> None:
    response = client.request(
        method, path, json={"password": PASSWORD} if method == "POST" else None
    )

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_deletes_with_the_password_and_drops_the_cookies(
    client: TestClient, headers: dict[str, str], fakes: FakeServices
) -> None:
    response = delete(client, headers, password=PASSWORD)

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert response.content == b""
    assert fakes.accounts.users == {}
    assert dropped_cookies_of(response) == {
        REFRESH_COOKIE_NAME: "/auth",
        DELETION_COOKIE_NAME: "/me/deletion",
    }


def test_refuses_every_call_of_the_account_once_deleted(
    client: TestClient, headers: dict[str, str]
) -> None:
    delete(client, headers, password=PASSWORD)

    for response in (
        client.get("/me", headers=headers),
        client.get("/me/deletion", headers=headers),
        delete(client, headers, password=PASSWORD),
        go_to_google(client, headers),
    ):
        assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_refuses_a_wrong_password_on_its_field(
    client: TestClient, headers: dict[str, str], user: FakeUser, fakes: FakeServices
) -> None:
    response = delete(client, headers, password=WRONG_PASSWORD)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    issues = response.json()["errors"]
    assert [(issue["field"], issue["code"]) for issue in issues] == [("password", "wrong_password")]
    assert fakes.accounts.by_id(user.id) is user
    assert "set-cookie" not in response.headers, "the session stays open"


@pytest.mark.parametrize("body", [{"password": ""}, {"password": 12}, {"password": "a" * 5000}, []])
def test_refuses_a_password_of_another_shape(
    client: TestClient, headers: dict[str, str], user: FakeUser, fakes: FakeServices, body: object
) -> None:
    response = client.post("/me/deletion", headers=headers, json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert fakes.accounts.by_id(user.id) is user


def test_tells_when_to_try_again_after_too_many_failures(
    client: TestClient, headers: dict[str, str], user: FakeUser, fakes: FakeServices
) -> None:
    for _ in range(5):
        delete(client, headers, password=WRONG_PASSWORD)
    fakes.clock.advance(timedelta(minutes=3))

    response = delete(client, headers, password=PASSWORD)

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")
    assert response.headers["retry-after"] == str(12 * 60)
    assert fakes.accounts.by_id(user.id) is user


def test_refuses_the_only_admin_of_a_team(
    client: TestClient, headers: dict[str, str], user: FakeUser, fakes: FakeServices
) -> None:
    add_colleague(fakes, of=user, email="hugo@maisonlumen.fr")

    response = delete(client, headers, password=PASSWORD)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="last-admin")
    assert fakes.accounts.by_id(user.id) is user


def test_goes_to_google_with_the_address_of_the_account(
    client: TestClient, headers: dict[str, str], user: FakeUser
) -> None:
    response = go_to_google(client, headers)

    assert response.status_code == HTTPStatus.OK
    location = response.json()["authorize_url"]
    assert location.startswith(f"{GOOGLE_PAGE}?")
    query = query_of(location)
    assert query["login_hint"] == user.email
    assert query["redirect_uri"] == f"{BASE_URL}/auth/google/callback"
    cookie = cookie_of(response, GOOGLE_COOKIE_NAME)[GOOGLE_COOKIE_NAME]
    assert cookie["path"] == "/auth/google"
    assert cookie["httponly"]
    assert cookie["secure"]


def test_answers_503_when_the_sign_in_with_google_is_off(
    client: TestClient, headers: dict[str, str], app: FastAPI
) -> None:
    app.dependency_overrides[get_google_services] = lambda: None

    response = go_to_google(client, headers)

    assert_problem(
        response, status=HTTPStatus.SERVICE_UNAVAILABLE, code="google-sign-in-unavailable"
    )
    assert "set-cookie" not in response.headers


def test_comes_back_to_the_profile_with_a_proof_and_no_session(
    client: TestClient, headers: dict[str, str], fakes: FakeServices, user: FakeUser
) -> None:
    sessions = len(fakes.sessions.sessions)

    response = prove(client, headers)

    assert response.status_code == HTTPStatus.SEE_OTHER
    assert response.headers["location"] == f"{WEB_APP_URL}/profil?suppression=confirme"
    cookie = cookie_of(response, DELETION_COOKIE_NAME)[DELETION_COOKIE_NAME]
    assert cookie["path"] == "/me/deletion"
    assert cookie["httponly"]
    assert cookie["secure"]
    assert cookie["samesite"].lower() == "lax"
    assert not any(
        value.startswith(f"{REFRESH_COOKIE_NAME}=")
        for value in response.headers.get_list("set-cookie")
    )
    assert len(fakes.sessions.sessions) == sessions
    assert fakes.accounts.by_id(user.id) is user, "nothing is deleted before the button"


def test_deletes_with_the_proof_from_google(
    client: TestClient, headers: dict[str, str], fakes: FakeServices, user: FakeUser
) -> None:
    user.password_hash = None
    prove(client, headers)

    response = delete(client, headers)

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert fakes.accounts.users == {}


def test_refuses_without_a_proof_from_google(
    client: TestClient, headers: dict[str, str], fakes: FakeServices, user: FakeUser
) -> None:
    response = delete(client, headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="google-proof-missing")
    assert dropped_cookies_of(response) == {DELETION_COOKIE_NAME: "/me/deletion"}
    assert fakes.accounts.by_id(user.id) is user


def test_refuses_a_proof_from_google_older_than_five_minutes(
    client: TestClient, headers: dict[str, str], fakes: FakeServices, user: FakeUser
) -> None:
    prove(client, headers)
    fakes.clock.advance(timedelta(minutes=5))

    response = delete(client, headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="google-proof-expired")
    assert dropped_cookies_of(response) == {DELETION_COOKIE_NAME: "/me/deletion"}
    assert fakes.accounts.by_id(user.id) is user
    assert_problem(delete(client, headers), status=HTTPStatus.CONFLICT, code="google-proof-missing")


def assert_leads_to(response: Response, reason: str) -> None:
    """Check that the way back leads to the dialog with a refusal, and proves nothing."""
    assert response.status_code == HTTPStatus.SEE_OTHER
    assert response.headers["location"] == f"{WEB_APP_URL}/profil?suppression={reason}"
    names = {value.split("=", 1)[0] for value in response.headers.get_list("set-cookie")}
    assert not names & {REFRESH_COOKIE_NAME, DELETION_COOKIE_NAME}


def test_never_names_nor_creates_another_google_account(
    client: TestClient, headers: dict[str, str], google: FakeGoogle, fakes: FakeServices
) -> None:
    google.identity = JADE

    response = prove(client, headers)

    assert_leads_to(response, "autre-compte")
    assert JADE.email not in response.headers["location"]
    assert list(fakes.accounts.users) == [CAMILLE.email]
    assert_problem(delete(client, headers), status=HTTPStatus.CONFLICT, code="google-proof-missing")


def test_refuses_the_google_account_of_another_member(
    client: TestClient, headers: dict[str, str], google: FakeGoogle, fakes: FakeServices
) -> None:
    fakes.accounts.add_user(email=JADE.email, workspace="Atelier Morel")
    sessions = len(fakes.sessions.sessions)
    google.identity = JADE

    assert_leads_to(prove(client, headers), "autre-compte")
    assert len(fakes.sessions.sessions) == sessions


@pytest.mark.parametrize(
    ("google_error", "reason"), [("access_denied", "refus"), ("server_error", "erreur")]
)
def test_tells_that_google_gave_no_account(
    client: TestClient, headers: dict[str, str], google_error: str, reason: str
) -> None:
    state = state_of(go_to_google(client, headers))

    assert_leads_to(come_back(client, state=state, error=google_error), reason)


def test_tells_that_google_took_too_long(
    client: TestClient, headers: dict[str, str], fakes: FakeServices
) -> None:
    state = state_of(go_to_google(client, headers))
    fakes.clock.advance(timedelta(minutes=10))

    assert_leads_to(come_back(client, state=state, code=CODE), "expire")


def test_comes_back_to_the_profile_without_the_cookie_of_the_start(
    client: TestClient, headers: dict[str, str]
) -> None:
    state = state_of(go_to_google(client, headers))
    client.cookies.clear()

    assert_leads_to(come_back(client, state=state, code=CODE), "expire")


def test_comes_back_to_the_profile_when_google_was_turned_off_meanwhile(
    client: TestClient, headers: dict[str, str], app: FastAPI
) -> None:
    state = state_of(go_to_google(client, headers))
    app.dependency_overrides[get_google_services] = lambda: None

    assert_leads_to(come_back(client, state=state, code=CODE), "indisponible")


@pytest.mark.parametrize("path", ["/me/deletion", "/me/deletion/google"])
def test_refuses_the_shared_demo_account(
    client: TestClient, fakes: FakeServices, path: str
) -> None:
    visitor = fakes.accounts.add_demo_visitor()
    token = client.post("/auth/demo").json()["access_token"]

    response = client.post(
        path, headers={"Authorization": f"Bearer {token}"}, json={"password": PASSWORD}
    )

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="demo-account-locked")
    assert response.json()["detail"] == (
        "Compte de démonstration partagé\u00a0: il ne se supprime pas. Rien n’est supprimé."
    )
    assert fakes.accounts.by_id(visitor.id) is visitor
