"""Tests of the routes that connect a social account, on in-memory doubles and the Simulator as
the network: the whole journey, the access rules, the addresses of the web app and the
authorization page of the Simulator.

The tests of `tests/api/accounts/test_database.py` run the journey on Postgres.
"""

import uuid
from dataclasses import replace
from http import HTTPStatus
from urllib.parse import parse_qs, urlencode, urlsplit

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response

from fanal.api.accounts.dependencies import (
    Provider,
    get_account_services,
    get_connection_services,
)
from fanal.application.accounts.ports import ConnectionServices
from fanal.domain.oauth import code_challenge_of
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.workspaces import Role
from fanal.settings import LOCAL_WEB_APP_URL
from tests.api.posts.utils import headers_of, member_headers
from tests.api.utils import BASE_URL, assert_problem
from tests.application.accounts.fakes import SEAL, FakeConnectionServices
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.posts.fakes import FakePostServices, workspace_of

ACCOUNTS_PAGE = f"{LOCAL_WEB_APP_URL}/comptes"
"""Accounts page of the web app of the tests."""

CALLBACK = f"{BASE_URL}/accounts/callback/linkedin"
"""Address that LinkedIn sends the browser back to."""


@pytest.fixture
def connection_fakes(fakes: FakeServices) -> FakeConnectionServices:
    """Doubles of the connections, on the accounts of the doubles of the authentication."""
    return FakeConnectionServices(posts=FakePostServices(auth=fakes))


@pytest.fixture
def client(auth_client: TestClient, connection_fakes: FakeConnectionServices) -> TestClient:
    """Client of an application whose social accounts and connections run on the doubles, with
    the Simulator of the application as the network, which follows no redirect."""
    app = auth_client.app
    assert isinstance(app, FastAPI)

    def services(provider: Provider) -> ConnectionServices:
        return replace(connection_fakes.services, provider=provider)

    app.dependency_overrides[get_connection_services] = services
    app.dependency_overrides[get_account_services] = lambda: connection_fakes.posts.account_services
    auth_client.follow_redirects = False
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.accounts.add_user(email="camille@maisonlumen.fr")


def start(
    client: TestClient, fakes: FakeServices, user: FakeUser, network: str = "linkedin"
) -> str:
    """Start a connection as a user, and return the address of the network."""
    response = client.post(f"/accounts/connect/{network}", headers=headers_of(fakes, user))
    assert response.status_code == HTTPStatus.OK
    url: str = response.json()["authorize_url"]
    return url


def query_of(url: str) -> dict[str, str]:
    """Return the parameters of an address, one value each."""
    return {name: values[0] for name, values in parse_qs(urlsplit(url).query).items()}


def location_of(response: Response) -> str:
    """Return where a redirect sends the browser."""
    assert response.status_code == HTTPStatus.SEE_OTHER
    return response.headers["location"]


def authorize(client: TestClient, url: str, **changes: str) -> Response:
    """Open the authorization page of the Simulator, with parameters changed."""
    parts = urlsplit(url)
    return client.get(parts.path, params=query_of(url) | changes)


def test_connects_an_account_through_the_simulator(
    client: TestClient,
    fakes: FakeServices,
    connection_fakes: FakeConnectionServices,
    camille: FakeUser,
) -> None:
    url = start(client, fakes, camille)

    assert url.startswith(f"{BASE_URL}/simulator/linkedin/authorize?")
    query = query_of(url)
    assert query["redirect_uri"] == CALLBACK
    assert query["code_challenge_method"] == "S256"
    assert query["login_hint"] == "Maison Lumen"
    callback = location_of(authorize(client, url))
    assert callback.startswith(f"{CALLBACK}?")
    assert query_of(callback)["state"] == query["state"]
    page = location_of(client.get(callback))
    [account] = connection_fakes.posts.posts.accounts
    assert page == f"{ACCOUNTS_PAGE}?connecte={account.id}"
    assert (account.network, account.display_name, account.handle) == (
        Network.LINKEDIN,
        "Maison Lumen",
        "Page entreprise",
    )
    assert account.token_encrypted is not None
    assert account.token_encrypted.startswith(SEAL + b"simulator-")
    assert account.status is AccountStatus.CONNECTED
    listed = client.get("/accounts", headers=headers_of(fakes, camille))
    assert [item["id"] for item in listed.json()["items"]] == [str(account.id)]


def test_the_challenge_of_the_simulator_is_the_one_of_the_verifier_kept(
    client: TestClient,
    fakes: FakeServices,
    connection_fakes: FakeConnectionServices,
    camille: FakeUser,
) -> None:
    url = start(client, fakes, camille)

    [connection] = connection_fakes.connections.by_hash.values()
    verifier = connection_fakes.cipher.decrypt(connection.code_verifier_encrypted)
    assert query_of(url)["code_challenge"] == code_challenge_of(verifier)


def test_a_callback_served_twice_tells_that_the_connection_expired(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    callback = location_of(authorize(client, start(client, fakes, camille)))
    client.get(callback)

    assert location_of(client.get(callback)) == f"{ACCOUNTS_PAGE}?echec=expire"


@pytest.mark.parametrize(
    ("query", "failure"),
    [
        ({}, "expire"),
        ({"state": "unknown", "code": "code"}, "expire"),
        ({"state": "unknown", "error": "access_denied"}, "expire"),
    ],
)
def test_a_callback_without_a_known_state_tells_that_the_connection_expired(
    client: TestClient, query: dict[str, str], failure: str
) -> None:
    response = client.get("/accounts/callback/linkedin", params=query)

    assert location_of(response) == f"{ACCOUNTS_PAGE}?echec={failure}"


@pytest.mark.parametrize(
    ("error", "failure"), [("access_denied", "refus"), ("temporarily_unavailable", "erreur")]
)
def test_a_callback_with_an_error_tells_why(
    client: TestClient, fakes: FakeServices, camille: FakeUser, error: str, failure: str
) -> None:
    state = query_of(start(client, fakes, camille))["state"]

    response = client.get("/accounts/callback/linkedin", params={"state": state, "error": error})

    assert location_of(response) == f"{ACCOUNTS_PAGE}?echec={failure}&reseau=linkedin"


def test_a_code_of_another_connection_fails(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    first = location_of(authorize(client, start(client, fakes, camille)))
    second_state = query_of(start(client, fakes, camille))["state"]

    response = client.get(
        "/accounts/callback/linkedin",
        params={"state": second_state, "code": query_of(first)["code"]},
    )

    assert location_of(response) == f"{ACCOUNTS_PAGE}?echec=erreur"


def test_a_callback_of_an_unknown_network_is_refused(client: TestClient) -> None:
    response = client.get("/accounts/callback/myspace", params={"state": "state"})

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
def test_only_an_admin_connects_an_account(
    client: TestClient,
    fakes: FakeServices,
    connection_fakes: FakeConnectionServices,
    camille: FakeUser,
    role: Role,
) -> None:
    headers = member_headers(fakes, connection_fakes.posts, owner=camille, role=role)

    response = client.post("/accounts/connect/linkedin", headers=headers)

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert connection_fakes.connections.by_hash == {}


def test_connecting_needs_an_access_token(client: TestClient) -> None:
    response = client.post("/accounts/connect/linkedin")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_refuses_an_unknown_network(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    response = client.post("/accounts/connect/myspace", headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_reconnects_an_account_of_the_workspace(
    client: TestClient,
    fakes: FakeServices,
    connection_fakes: FakeConnectionServices,
    camille: FakeUser,
) -> None:
    tiktok = connection_fakes.posts.posts.add_account(
        workspace_id=workspace_of(camille),
        network=Network.TIKTOK,
        display_name="lumen.atelier",
        handle="@lumen.atelier",
        status=AccountStatus.EXPIRED,
    )

    response = client.post(f"/accounts/{tiktok.id}/reconnect", headers=headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.OK
    url = response.json()["authorize_url"]
    assert url.startswith(f"{BASE_URL}/simulator/tiktok/authorize?")
    page = location_of(client.get(location_of(authorize(client, url))))
    assert page == f"{ACCOUNTS_PAGE}?reconnecte={tiktok.id}"
    assert tiktok.status is AccountStatus.CONNECTED
    assert (tiktok.display_name, tiktok.handle) == ("lumen.atelier", "@lumen.atelier")
    assert connection_fakes.posts.posts.accounts == [tiktok]


@pytest.mark.parametrize("whose", ["unknown", "another workspace"])
def test_reconnects_only_an_account_of_the_workspace(
    client: TestClient,
    fakes: FakeServices,
    connection_fakes: FakeConnectionServices,
    camille: FakeUser,
    whose: str,
) -> None:
    other = connection_fakes.posts.posts.add_account(workspace_id=uuid.uuid4(), network=Network.X)
    account_id = uuid.uuid4() if whose == "unknown" else other.id

    response = client.post(f"/accounts/{account_id}/reconnect", headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="account-not-found")


def test_refuses_a_reconnection_of_an_id_that_is_not_one(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    response = client.post("/accounts/abc/reconnect", headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


@pytest.mark.parametrize(
    "changes",
    [
        {"client_id": "other"},
        {"client_id": ""},
        {"redirect_uri": "https://ailleurs.test/accounts/callback/linkedin"},
        {"redirect_uri": f"{BASE_URL}/accounts/callback/x"},
        {"redirect_uri": ""},
    ],
)
def test_the_simulator_sends_codes_only_to_the_callback_of_fanal(
    client: TestClient, fakes: FakeServices, camille: FakeUser, changes: dict[str, str]
) -> None:
    response = authorize(client, start(client, fakes, camille), **changes)

    assert_problem(response, status=HTTPStatus.BAD_REQUEST, code="invalid-authorization-request")


@pytest.mark.parametrize(
    ("changes", "error"),
    [
        ({"response_type": "token"}, "unsupported_response_type"),
        ({"code_challenge_method": "plain"}, "invalid_request"),
        ({"code_challenge": ""}, "invalid_request"),
    ],
)
def test_the_simulator_sends_back_an_error_for_a_request_without_pkce(
    client: TestClient,
    fakes: FakeServices,
    camille: FakeUser,
    changes: dict[str, str],
    error: str,
) -> None:
    url = start(client, fakes, camille)

    callback = location_of(authorize(client, url, **changes))

    assert callback == f"{CALLBACK}?{urlencode({'error': error, 'state': query_of(url)['state']})}"
    assert location_of(client.get(callback)) == f"{ACCOUNTS_PAGE}?echec=erreur&reseau=linkedin"


def test_the_simulator_needs_a_state(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    callback = location_of(authorize(client, start(client, fakes, camille), state=""))

    assert callback == f"{CALLBACK}?error=invalid_request&state="
    assert location_of(client.get(callback)) == f"{ACCOUNTS_PAGE}?echec=expire"


def test_the_simulator_and_the_callback_need_no_access_token(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    url = start(client, fakes, camille)

    callback = authorize(client, url)
    page = client.get(location_of(callback))

    assert "authorization" not in {name.lower() for name in callback.request.headers}
    assert location_of(page).startswith(f"{ACCOUNTS_PAGE}?connecte=")


def test_only_the_routes_of_the_web_app_are_documented(client: TestClient) -> None:
    paths = client.get("/openapi.json").json()["paths"]

    assert {"/accounts/connect/{network}", "/accounts/{account_id}/reconnect"} <= set(paths)
    assert "/accounts/callback/{network}" in paths
    assert not [path for path in paths if path.startswith("/simulator")]
