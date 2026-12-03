"""Tests of the whole cycle of a session on Postgres: sign-up, renewal, sign-in, sign-out, and
what the database keeps of them."""

import hashlib
from collections.abc import Iterator
from dataclasses import replace
from datetime import timedelta
from http import HTTPStatus

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, create_engine, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.models import AuthAttempt, Membership, RefreshToken, User, Workspace
from fanal.adapters.security.access_tokens import JwtAccessTokens
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.application.auth.fakes import PASSWORD, START, FixedClock

pytestmark = pytest.mark.database

BASE_URL = "https://testserver"
"""Address of the API in the tests: HTTPS, or the client would not send the `Secure` cookie."""

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

SIGNUP = {
    "name": "Camille Roux",
    "email": "Camille@MaisonLumen.fr",
    "password": PASSWORD,
    "workspace_name": "Maison Lumen",
}
"""Body of the sign-up of the tests, with capitals in the address."""

TABLES = "users, workspaces, auth_attempts"
"""Tables that the tests empty, the others with them (`CASCADE`)."""


@pytest.fixture(scope="module")
def auth_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("auth")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def clock() -> FixedClock:
    """Clock of the application, which the tests move."""
    return FixedClock()


@pytest.fixture
def database_client(
    settings: Settings, auth_engine: Engine, clock: FixedClock
) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = auth_engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=clock
    )
    try:
        with TestClient(app, base_url=BASE_URL) as client:
            yield client
    finally:
        with auth_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


@pytest.fixture
def db(auth_engine: Engine) -> Iterator[Session]:
    """Session that reads what the application saved."""
    with Session(auth_engine) as session:
        yield session


def cookie_of(response: Response) -> str:
    """Return the refresh token that a response puts in its cookie."""
    token = response.cookies.get(REFRESH_COOKIE_NAME)
    assert token
    return token


def sha256(value: str) -> str:
    """Return the SHA-256 of a value, in hexadecimal."""
    return hashlib.sha256(value.encode()).hexdigest()


def sessions(db: Session) -> list[RefreshToken]:
    """Return the refresh tokens, in the order of their expiry then of their id."""
    db.expire_all()
    return list(db.scalars(select(RefreshToken).order_by(RefreshToken.expires_at)))


def refresh_with(client: TestClient, token: str) -> Response:
    """Renew the session of a given refresh token, whatever the cookies of the client."""
    client.cookies.clear()
    return client.post("/auth/refresh", headers={"cookie": f"{REFRESH_COOKIE_NAME}={token}"})


def test_signs_up_the_admin_of_a_new_workspace(database_client: TestClient, db: Session) -> None:
    response = database_client.post("/auth/signup", json=SIGNUP)

    assert response.status_code == HTTPStatus.CREATED
    user = db.scalars(select(User)).one()
    workspace = db.scalars(select(Workspace)).one()
    membership = db.scalars(select(Membership)).one()
    assert (user.email, user.name) == (EMAIL, "Camille Roux")
    assert user.password_hash is not None
    assert user.password_hash.startswith("$argon2id$")
    assert PASSWORD not in user.password_hash
    assert workspace.name == "Maison Lumen"
    assert (membership.user_id, membership.workspace_id) == (user.id, workspace.id)
    assert membership.role is Role.ADMIN
    assert response.json()["user"]["id"] == str(user.id)
    assert response.json()["workspace"]["id"] == str(workspace.id)


def test_stores_the_refresh_token_hashed(database_client: TestClient, db: Session) -> None:
    token = cookie_of(database_client.post("/auth/signup", json=SIGNUP))

    [stored] = sessions(db)
    assert stored.token_hash == sha256(token)
    assert token not in stored.token_hash
    assert stored.expires_at == START + timedelta(hours=12)
    assert (stored.persistent, stored.revoked_at, stored.replaced_at) == (False, None, None)


def test_issues_an_access_token_that_the_api_reads(database_client: TestClient) -> None:
    body = database_client.post("/auth/signup", json=SIGNUP).json()

    app = database_client.app
    assert isinstance(app, FastAPI)
    tokens = app.state.resources.access_tokens
    assert isinstance(tokens, JwtAccessTokens)
    assert str(tokens.read(body["access_token"], now=START)) == body["user"]["id"]


def test_runs_the_whole_cycle_of_a_session(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    signed_up = cookie_of(database_client.post("/auth/signup", json=SIGNUP))
    clock.advance(timedelta(minutes=20))

    renewal = database_client.post("/auth/refresh")
    assert renewal.status_code == HTTPStatus.OK
    renewed = cookie_of(renewal)
    replaced, current = sessions(db)
    assert replaced.token_hash == sha256(signed_up)
    assert replaced.revoked_at == replaced.replaced_at == START + timedelta(minutes=20)
    assert current.token_hash == sha256(renewed)
    assert current.expires_at == START + timedelta(minutes=20, hours=12)

    database_client.cookies.clear()
    login = database_client.post(
        "/auth/login", json={"email": EMAIL, "password": PASSWORD, "remember": True}
    )
    assert login.status_code == HTTPStatus.OK
    persistent = sessions(db)[-1]
    assert persistent.persistent is True
    assert persistent.expires_at == START + timedelta(minutes=20, days=30)

    assert database_client.post("/auth/logout").status_code == HTTPStatus.NO_CONTENT
    assert sessions(db)[-1].revoked_at == START + timedelta(minutes=20)
    assert sessions(db)[-1].replaced_at is None

    assert refresh_with(database_client, cookie_of(login)).status_code == HTTPStatus.UNAUTHORIZED
    assert refresh_with(database_client, renewed).status_code == HTTPStatus.OK


def test_closes_every_session_when_a_replaced_token_comes_back(
    database_client: TestClient, db: Session
) -> None:
    stolen = cookie_of(database_client.post("/auth/signup", json=SIGNUP))
    renewed = cookie_of(database_client.post("/auth/refresh"))
    database_client.cookies.clear()
    other_device = cookie_of(
        database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    )

    response = refresh_with(database_client, stolen)

    assert response.status_code == HTTPStatus.UNAUTHORIZED
    assert all(session.revoked_at is not None for session in sessions(db))
    for token in (renewed, other_device):
        assert refresh_with(database_client, token).status_code == HTTPStatus.UNAUTHORIZED


def test_refuses_an_expired_session(database_client: TestClient, clock: FixedClock) -> None:
    database_client.post("/auth/signup", json=SIGNUP)
    clock.advance(timedelta(hours=12))

    response = database_client.post("/auth/refresh")

    assert response.status_code == HTTPStatus.UNAUTHORIZED
    assert response.json()["type"].endswith("/invalid-session")


def test_refuses_a_second_account_for_an_address_in_any_case(
    database_client: TestClient, db: Session
) -> None:
    database_client.post("/auth/signup", json=SIGNUP)

    response = database_client.post("/auth/signup", json={**SIGNUP, "email": EMAIL.upper()})

    assert response.status_code == HTTPStatus.CONFLICT
    assert db.scalar(select(User).where(User.email == EMAIL)) is not None
    assert len(db.scalars(select(Workspace)).all()) == 1


def test_signs_in_with_the_address_in_any_case(database_client: TestClient) -> None:
    database_client.post("/auth/signup", json=SIGNUP)

    response = database_client.post(
        "/auth/login", json={"email": " CAMILLE@maisonlumen.fr ", "password": PASSWORD}
    )

    assert response.status_code == HTTPStatus.OK
    assert response.json()["workspace"]["role"] == "admin"


def test_waits_after_five_failures_then_lets_the_address_in(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    database_client.post("/auth/signup", json=SIGNUP)
    wrong = {"email": EMAIL, "password": PASSWORD.lower()}
    for _ in range(5):
        response = database_client.post("/auth/login", json=wrong)
        assert response.status_code == HTTPStatus.UNAUTHORIZED

    refused = database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert refused.status_code == HTTPStatus.TOO_MANY_REQUESTS
    assert refused.headers["retry-after"] == "900"
    key_hashes = set(db.scalars(select(AuthAttempt.key_hash)))
    assert sha256(EMAIL) in key_hashes
    assert all(EMAIL not in key_hash for key_hash in key_hashes)

    clock.advance(timedelta(minutes=15))
    accepted = database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert accepted.status_code == HTTPStatus.OK
    db.expire_all()
    assert sha256(EMAIL) not in set(db.scalars(select(AuthAttempt.key_hash)))


def test_forgets_the_attempts_older_than_every_window(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    clock.advance(timedelta(hours=1, seconds=1))

    database_client.post("/auth/login", json={"email": "hugo@maisonlumen.fr", "password": "x"})

    times = set(db.scalars(select(AuthAttempt.attempted_at)))
    assert times == {START + timedelta(hours=1, seconds=1)}
