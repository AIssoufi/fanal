"""Tests of the connection of a social account on Postgres: the whole journey through the
Simulator, the encrypted token, a reconnection, and the isolation of the workspaces."""

from collections.abc import Iterator
from dataclasses import replace
from http import HTTPStatus
from urllib.parse import parse_qs, urlsplit

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, func, select, text, update
from sqlalchemy.orm import Session

from fanal.adapters.database.models import AccountConnection, SocialAccount
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.domain.social_accounts import AccountStatus
from fanal.main import create_app
from fanal.settings import LOCAL_WEB_APP_URL, Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, FixedClock

pytestmark = pytest.mark.database

TABLES = "users, workspaces, auth_attempts, jobs"
"""Tables that the tests empty, the others with them (`CASCADE`)."""

CONNECTED_PAGE = f"{LOCAL_WEB_APP_URL}/comptes?connecte="
"""Start of the address of the accounts page after a connection."""

RECONNECTED_PAGE = f"{LOCAL_WEB_APP_URL}/comptes?reconnecte="
"""Start of the address of the accounts page after a reconnection."""


@pytest.fixture(scope="module")
def accounts_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("accounts")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, accounts_engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the test database, which follows no redirect, emptied after
    the test."""
    settings.database_url = accounts_engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL, follow_redirects=False) as test_client:
            yield test_client
    finally:
        with accounts_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


def sign_up(client: TestClient, *, email: str, workspace: str) -> dict[str, str]:
    """Sign up the admin of a new workspace, and return the header of their access token."""
    response = client.post(
        "/auth/signup",
        json={
            "name": "Camille Roux",
            "email": email,
            "password": PASSWORD,
            "workspace_name": workspace,
        },
    )
    assert response.status_code == HTTPStatus.CREATED
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def go_through_the_simulator(client: TestClient, authorize_url: str) -> str:
    """Accept on the authorization page of the Simulator, come back to the API, and return the
    address of the web app it sends the browser to."""
    parts = urlsplit(authorize_url)
    query = {name: values[0] for name, values in parse_qs(parts.query).items()}
    callback = client.get(parts.path, params=query)
    assert callback.status_code == HTTPStatus.SEE_OTHER
    page = client.get(callback.headers["location"])
    assert page.status_code == HTTPStatus.SEE_OTHER
    location: str = page.headers["location"]
    return location


def connect(client: TestClient, headers: dict[str, str], network: str) -> str:
    """Connect an account of a network, and return the id of the account."""
    started = client.post(f"/accounts/connect/{network}", headers=headers)
    assert started.status_code == HTTPStatus.OK
    page = go_through_the_simulator(client, started.json()["authorize_url"])
    assert page.startswith(CONNECTED_PAGE)
    return page.removeprefix(CONNECTED_PAGE)


def row_of(engine: Engine, account_id: str) -> SocialAccount:
    """Return the row of a social account."""
    with Session(engine) as session:
        row = session.get(SocialAccount, account_id)
        assert row is not None
        session.expunge(row)
        return row


def test_connects_an_account_with_its_token_encrypted(
    accounts_engine: Engine, client: TestClient
) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")

    account_id = connect(client, camille, "x")

    listed = client.get("/accounts", headers=camille).json()["items"]
    row = row_of(accounts_engine, account_id)
    assert row.expires_at is not None
    assert listed == [
        {
            "id": account_id,
            "network": "x",
            "display_name": "Maison Lumen",
            "handle": "@maisonlumen",
            "status": "connected",
            "expires_at": row.expires_at.isoformat().replace("+00:00", "Z"),
            "published_this_month": 0,
            "scheduled": 0,
            "settings": {"slots": [], "signature": "", "requires_review": False},
        }
    ]
    assert row.token_encrypted is not None
    assert b"simulator-" not in row.token_encrypted
    cipher = client.app.state.resources.token_cipher  # type: ignore[attr-defined]
    assert cipher.decrypt(row.token_encrypted).startswith("simulator-")
    with Session(accounts_engine) as session:
        assert session.scalar(select(func.count()).select_from(AccountConnection)) == 0


def test_connecting_the_same_account_again_renews_it(
    accounts_engine: Engine, client: TestClient
) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    first = connect(client, camille, "linkedin")
    old_token = row_of(accounts_engine, first).token_encrypted

    second = connect(client, camille, "linkedin")

    assert second == first
    assert row_of(accounts_engine, first).token_encrypted != old_token
    assert len(client.get("/accounts", headers=camille).json()["items"]) == 1


def test_reconnects_an_expired_account(accounts_engine: Engine, client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    account_id = connect(client, camille, "tiktok")
    with accounts_engine.begin() as connection:
        connection.execute(
            update(SocialAccount)
            .where(SocialAccount.id == account_id)
            .values(status=AccountStatus.EXPIRED, display_name="lumen.atelier")
        )

    started = client.post(f"/accounts/{account_id}/reconnect", headers=camille)
    page = go_through_the_simulator(client, started.json()["authorize_url"])

    assert page == f"{RECONNECTED_PAGE}{account_id}"
    row = row_of(accounts_engine, account_id)
    assert (row.status, row.display_name) == (AccountStatus.CONNECTED, "lumen.atelier")


def test_keeps_each_workspace_to_its_accounts(client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    morel = sign_up(client, email="paul@ateliermorel.fr", workspace="Atelier Morel")
    account_id = connect(client, camille, "facebook")

    response = client.post(f"/accounts/{account_id}/reconnect", headers=morel)

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="account-not-found")
    other = connect(client, morel, "facebook")
    assert other != account_id
    assert [item["id"] for item in client.get("/accounts", headers=morel).json()["items"]] == [
        other
    ]
