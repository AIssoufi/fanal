"""Tests of the routes of the sign-in with Google, on in-memory doubles and a Google of the tests:
the redirects, the cookies, and the page of the web app that each end leads to."""

from dataclasses import replace
from http import HTTPStatus
from http.cookies import SimpleCookie
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response

from fanal.adapters.security.sign_in_seal import JwtSignUpSeal
from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.auth.dependencies import get_google_services
from fanal.api.auth.google_redirects import GOOGLE_COOKIE_NAME, SIGN_UP_COOKIE_NAME
from fanal.domain.demo import DEMO_VISITOR_EMAIL
from fanal.domain.sessions import PERSISTENT_SESSION_LIFETIME
from fanal.main import create_app
from fanal.settings import Settings
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.auth.google_fakes import (
    CAMILLE,
    GOOGLE_PAGE,
    JADE,
    SEAL_SECRET,
    FakeGoogle,
    google_services_of,
    query_of,
)

WEB_APP_URL = "https://fanal.test"
"""Address of the web app of the tests."""

CALLBACK = "/auth/google/callback"
"""Route that Google sends the browser back to."""

RETURN_PATH = "/calendrier?vue=semaine"
"""Page that the user asked for before signing in."""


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
def client(auth_client: TestClient, fakes: FakeServices, google: FakeGoogle) -> TestClient:
    """Client of an application whose sign-in with Google runs on the Google of the tests."""
    app = auth_client.app
    assert isinstance(app, FastAPI)
    app.dependency_overrides[get_google_services] = lambda: google_services_of(
        google=google, fakes=fakes
    )
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen, at the address of her Google account."""
    return fakes.accounts.add_user(email=CAMILLE.email)


def cookie_of(response: Response, name: str) -> SimpleCookie:
    """Return the cookie of a name that a response sets."""
    [header] = [
        value for value in response.headers.get_list("set-cookie") if value.startswith(f"{name}=")
    ]
    cookie = SimpleCookie()
    cookie.load(header)
    return cookie


def start(client: TestClient, **body: object) -> Response:
    """Press "Continuer avec Google": the API answers the page of Google."""
    return client.post("/auth/google", json=body)


def google_page_of(response: Response) -> str:
    """Return the page of Google that a start answers."""
    url = response.json()["authorize_url"]
    assert isinstance(url, str)
    return url


def come_back(client: TestClient, **params: str) -> Response:
    """Come back from Google to the API, without following the redirect to the web app."""
    return client.get(CALLBACK, params=params, follow_redirects=False)


def sign_in(client: TestClient, **body: object) -> Response:
    """Start a sign-in, then come back from Google with its state and a code."""
    state = query_of(google_page_of(start(client, **body)))["state"]
    return come_back(client, state=state, code="4/0AeaYSHB-code")


def failure_of(response: Response) -> dict[str, list[str]]:
    """Return the query of the sign-in page that a failure leads to."""
    location = urlsplit(response.headers["location"])
    assert f"{location.scheme}://{location.netloc}{location.path}" == f"{WEB_APP_URL}/connexion"
    return parse_qs(location.query)


def test_sends_the_browser_to_google_with_the_sign_in_in_a_cookie(
    client: TestClient, google: FakeGoogle
) -> None:
    response = start(client, return_path=RETURN_PATH)

    assert response.status_code == HTTPStatus.OK
    location = google_page_of(response)
    assert location.startswith(f"{GOOGLE_PAGE}?")
    assert query_of(location)["redirect_uri"] == f"{BASE_URL}{CALLBACK}"
    cookie = cookie_of(response, GOOGLE_COOKIE_NAME)[GOOGLE_COOKIE_NAME]
    assert cookie["path"] == "/auth/google"
    assert cookie["max-age"] == "600"
    assert cookie["httponly"]
    assert cookie["secure"]
    assert cookie["samesite"].lower() == "lax"


def test_answers_503_when_the_sign_in_with_google_is_off(auth_client: TestClient) -> None:
    response = start(auth_client, return_path=RETURN_PATH)

    assert_problem(
        response, status=HTTPStatus.SERVICE_UNAVAILABLE, code="google-sign-in-unavailable"
    )
    assert "set-cookie" not in response.headers


def test_offers_the_account_that_signs_in_again_first(client: TestClient) -> None:
    response = start(client, return_path=RETURN_PATH, email=" Camille@MaisonLumen.fr")

    assert response.status_code == HTTPStatus.OK
    assert query_of(google_page_of(response))["login_hint"] == CAMILLE.email


@pytest.mark.parametrize(
    "body",
    [
        {"remember": "maybe"},
        {"return_path": 12},
        {"remember": None},
        [],
        {"email": "camille"},
        {"email": 12},
        {"email": f"{'c' * 320}@maisonlumen.fr"},
    ],
)
def test_refuses_a_body_of_other_types(client: TestClient, body: object) -> None:
    response = client.post("/auth/google", json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert "set-cookie" not in response.headers


def test_refuses_a_start_without_a_body(client: TestClient) -> None:
    response = client.post("/auth/google")

    assert response.status_code == HTTPStatus.UNPROCESSABLE_CONTENT


def test_starts_without_a_database(
    settings: Settings, fakes: FakeServices, google: FakeGoogle
) -> None:
    app = create_app(settings)
    app.dependency_overrides[get_google_services] = lambda: google_services_of(
        google=google, fakes=fakes
    )

    with TestClient(app, base_url=BASE_URL) as plain:
        response = start(plain)

    assert response.status_code == HTTPStatus.OK
    assert google_page_of(response).startswith(f"{GOOGLE_PAGE}?")


def test_opens_a_session_and_the_page_asked_for(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    response = sign_in(client, return_path=RETURN_PATH)

    assert response.status_code == HTTPStatus.SEE_OTHER
    assert response.headers["location"] == f"{WEB_APP_URL}{RETURN_PATH}"
    refresh = cookie_of(response, REFRESH_COOKIE_NAME)[REFRESH_COOKIE_NAME]
    assert refresh["path"] == "/auth"
    assert refresh["httponly"]
    assert not refresh["max-age"]
    assert cookie_of(response, GOOGLE_COOKIE_NAME)[GOOGLE_COOKIE_NAME]["max-age"] == "0"
    [session] = fakes.sessions.valid()
    assert session.user_id == camille.id


def test_opens_the_dashboard_without_a_page_asked_for(
    client: TestClient, camille: FakeUser
) -> None:
    response = sign_in(client)

    assert response.headers["location"] == f"{WEB_APP_URL}/"


def test_keeps_the_session_when_the_user_chose_to_stay_signed_in(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    response = sign_in(client, remember=True)

    refresh = cookie_of(response, REFRESH_COOKIE_NAME)[REFRESH_COOKIE_NAME]
    assert refresh["max-age"] == str(int(PERSISTENT_SESSION_LIFETIME.total_seconds()))
    [session] = fakes.sessions.valid()
    assert session.persistent


def test_renews_the_session_that_google_opened(client: TestClient, camille: FakeUser) -> None:
    sign_in(client)

    response = client.post("/auth/refresh")

    assert response.status_code == HTTPStatus.OK
    assert response.json()["user"]["email"] == CAMILLE.email


@pytest.mark.parametrize(
    "return_path", ["//evil.example", "/\\evil.example", "https://evil.example", "calendrier"]
)
def test_opens_the_dashboard_rather_than_another_site(
    client: TestClient, camille: FakeUser, return_path: str
) -> None:
    response = sign_in(client, return_path=return_path)

    assert response.headers["location"] == f"{WEB_APP_URL}/"


def test_refuses_a_browser_that_did_not_start_the_sign_in(
    client: TestClient, google: FakeGoogle, camille: FakeUser
) -> None:
    state = query_of(google_page_of(start(client)))["state"]
    client.cookies.clear()

    response = come_back(client, state=state, code="4/0AeaYSHB-code")

    assert failure_of(response) == {"echec": ["expire"]}
    assert google.exchanges == []


def test_serves_the_cookie_of_the_start_once(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    state = query_of(google_page_of(start(client)))["state"]
    come_back(client, state=state, code="4/0AeaYSHB-code")

    response = come_back(client, state=state, code="4/0AeaYSHB-code")

    assert failure_of(response) == {"echec": ["expire"]}
    assert len(fakes.sessions.valid()) == 1


def test_tells_that_the_user_refused(client: TestClient, camille: FakeUser) -> None:
    state = query_of(google_page_of(start(client, return_path=RETURN_PATH)))["state"]

    response = come_back(client, state=state, error="access_denied")

    assert failure_of(response) == {"echec": ["refus"], "retour": [RETURN_PATH]}
    assert cookie_of(response, GOOGLE_COOKIE_NAME)[GOOGLE_COOKIE_NAME]["max-age"] == "0"


def test_sends_an_address_without_an_account_to_the_step_of_the_sign_up(
    client: TestClient, fakes: FakeServices, google: FakeGoogle
) -> None:
    google.identity = JADE

    response = sign_in(client, return_path=RETURN_PATH, remember=True)

    assert response.status_code == HTTPStatus.SEE_OTHER
    assert response.headers["location"] == f"{WEB_APP_URL}/inscription/google"
    cookie = cookie_of(response, SIGN_UP_COOKIE_NAME)[SIGN_UP_COOKIE_NAME]
    assert cookie["path"] == "/auth/google/signup"
    assert cookie["max-age"] == "1800"
    assert cookie["httponly"]
    assert cookie["secure"]
    assert cookie["samesite"].lower() == "lax"
    pending = JwtSignUpSeal(secret=SEAL_SECRET).unseal(cookie.value, now=fakes.clock.now())
    assert pending is not None
    assert (pending.email, pending.name, pending.persistent) == (JADE.email, "Jade Morel", True)
    assert cookie_of(response, GOOGLE_COOKIE_NAME)[GOOGLE_COOKIE_NAME]["max-age"] == "0"
    assert fakes.sessions.valid() == []
    assert fakes.accounts.users == {}
    assert REFRESH_COOKIE_NAME not in response.headers.get("set-cookie", "")


def test_tells_a_failure_for_the_address_of_the_shared_demo_account(
    client: TestClient, fakes: FakeServices, google: FakeGoogle
) -> None:
    fakes.accounts.add_demo_visitor()
    google.identity = replace(JADE, email=DEMO_VISITOR_EMAIL)

    response = sign_in(client)

    assert failure_of(response) == {"echec": ["erreur"]}
    assert SIGN_UP_COOKIE_NAME not in response.headers.get("set-cookie", "")


def test_signs_the_account_of_the_session_expired_dialog_in_again(
    client: TestClient, fakes: FakeServices
) -> None:
    user = fakes.accounts.add_user(email=CAMILLE.email, password_hash=None)

    response = sign_in(client, return_path="/publier", email=CAMILLE.email)

    assert response.headers["location"] == f"{WEB_APP_URL}/publier"
    [session] = fakes.sessions.valid()
    assert session.user_id == user.id


def test_tells_a_failure_when_google_verifies_another_account_than_the_dialog(
    client: TestClient, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    fakes.accounts.add_user(email=JADE.email, password_hash=None)
    google.identity = JADE

    response = sign_in(client, return_path="/publier", email=CAMILLE.email)

    assert failure_of(response) == {"echec": ["erreur"], "retour": ["/publier"]}
    assert REFRESH_COOKIE_NAME not in response.headers.get("set-cookie", "")
    assert SIGN_UP_COOKIE_NAME not in response.headers.get("set-cookie", "")
    assert fakes.sessions.valid() == []


def test_tells_an_account_without_a_workspace(client: TestClient, fakes: FakeServices) -> None:
    fakes.accounts.add_user(email=CAMILLE.email, workspace=None)

    response = sign_in(client)

    assert failure_of(response) == {"echec": ["sans-espace"]}


def test_tells_a_failure_of_google(
    client: TestClient, google: FakeGoogle, camille: FakeUser
) -> None:
    google.error = "Google refused the code: invalid_grant."

    response = sign_in(client, return_path="/brouillons")

    assert failure_of(response) == {"echec": ["erreur"], "retour": ["/brouillons"]}


def test_ends_a_sign_in_while_the_sign_in_with_google_is_off(auth_client: TestClient) -> None:
    response = come_back(auth_client, state="state", code="4/0AeaYSHB-code")

    assert failure_of(response) == {"echec": ["indisponible"]}


def test_answers_503_without_a_database(settings: Settings) -> None:
    with TestClient(create_app(settings), base_url=BASE_URL) as plain:
        response = come_back(plain, state="state", code="4/0AeaYSHB-code")

    assert_problem(response, status=HTTPStatus.SERVICE_UNAVAILABLE, code="database-unavailable")
