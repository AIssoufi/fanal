"""Tests of the settings that the shared demo account may not change, on Postgres after the seed of
the demo: every route that would lock the other visitors out, or write to a real address, refuses it
whatever its role, and the database stays as it was."""

from collections.abc import Callable, Iterator
from dataclasses import dataclass, replace
from http import HTTPStatus
from typing import Any
from urllib.parse import parse_qs, urlsplit

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, select, text, update
from sqlalchemy.orm import Session

from fanal.adapters.database.base import Base
from fanal.adapters.database.demo.seed import DEMO_WORKSPACE_ID, seed_demo
from fanal.adapters.database.models import (
    AccountConnection,
    Job,
    Membership,
    SocialAccount,
    User,
)
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DemoLock
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import LOCAL_WEB_APP_URL, Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import START, FixedClock

pytestmark = pytest.mark.database

TABLES = "users, workspaces, auth_attempts, jobs"
"""Tables that the tests empty, the others with them (`CASCADE`)."""

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, admin of the demo workspace, whose account no visitor opens."""

HUGO_EMAIL = "hugo@maisonlumen.fr"
"""Address of Hugo Martin, editor of the demo workspace whose posts go through a review."""

STRANGER_EMAIL = "someone@example.com"
"""Address outside the demo, which an invitation would write to."""


@dataclass(frozen=True)
class LockedCall:
    """Call of the API that the shared demo account may not make."""

    method: str
    path: str
    """Path of the route, whose `{hugo}` and `{account}` stand for the ids of the demo."""
    lock: DemoLock
    body: dict[str, Any] | None = None


LOCKED_CALLS = {
    "role of a member": LockedCall(
        "PATCH", "/members/{hugo}", DemoLock.MEMBER_CHANGE, {"role": "viewer"}
    ),
    "review of a member": LockedCall(
        "PATCH", "/members/{hugo}", DemoLock.MEMBER_CHANGE, {"requires_review": False}
    ),
    "invitation": LockedCall(
        "POST", "/invitations", DemoLock.INVITATION, {"email": STRANGER_EMAIL, "role": "admin"}
    ),
    "connection": LockedCall("POST", "/accounts/connect/linkedin", DemoLock.NETWORKS),
    "reconnection": LockedCall("POST", "/accounts/{account}/reconnect", DemoLock.NETWORKS),
    "settings of an account": LockedCall(
        "PATCH", "/accounts/{account}", DemoLock.NETWORKS, {"display_name": "Pris"}
    ),
    "disconnection": LockedCall("DELETE", "/accounts/{account}", DemoLock.NETWORKS),
    "password": LockedCall(
        "POST",
        "/me/password",
        DemoLock.PASSWORD,
        {"current_password": None, "new_password": "Phare2027"},
    ),
    "address": LockedCall("PATCH", "/me", DemoLock.EMAIL, {"email": STRANGER_EMAIL}),
}
"""Calls that the decision of the designer refuses, by what they would change."""

TEAM_AND_NETWORK_CALLS = [
    name
    for name, call in LOCKED_CALLS.items()
    if call.lock in {DemoLock.MEMBER_CHANGE, DemoLock.INVITATION, DemoLock.NETWORKS}
]
"""Calls that an admin of the workspace may make, and that the demo refuses."""


@pytest.fixture(scope="module")
def engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("demo_locks")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the seeded demo, which follows no redirect, emptied after the
    test."""
    with Session(engine) as session:
        seed_demo(session, now=START)
        session.commit()
    settings.database_url = engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL, follow_redirects=False) as test_client:
            yield test_client
    finally:
        with engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


@pytest.fixture
def path_of(engine: Engine) -> Callable[[LockedCall], str]:
    """Tell the path of a call, with the ids of Hugo and of the first account of the demo."""

    def fill(call: LockedCall) -> str:
        with Session(engine) as session:
            hugo = session.scalars(select(User.id).where(User.email == HUGO_EMAIL)).one()
            account = session.scalars(
                select(SocialAccount.id).where(SocialAccount.network == Network.FACEBOOK)
            ).one()
        return call.path.format(hugo=hugo, account=account)

    return fill


def set_visitor_role(engine: Engine, role: Role) -> None:
    """Give the shared demo account a role in the demo workspace."""
    visitor = select(User.id).where(User.email == DEMO_VISITOR_EMAIL).scalar_subquery()
    with engine.begin() as connection:
        connection.execute(
            update(Membership).where(Membership.user_id == visitor).values(role=role)
        )


def open_demo(client: TestClient) -> dict[str, str]:
    """Open a demo session, and return the header of its access token."""
    response = client.post("/auth/demo")
    assert response.status_code == HTTPStatus.OK
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def headers_of_camille(client: TestClient, engine: Engine) -> dict[str, str]:
    """Return the header of an access token of Camille Roux, who has no password to sign in."""
    app = client.app
    assert isinstance(app, FastAPI)
    with Session(engine) as session:
        camille = session.scalars(select(User.id).where(User.email == CAMILLE_EMAIL)).one()
    token = app.state.resources.access_tokens.issue(
        user_id=camille, session_id=DEMO_WORKSPACE_ID, now=START
    )
    return {"Authorization": f"Bearer {token}"}


def rows_of(engine: Engine) -> dict[str, list[tuple[Any, ...]]]:
    """Return every row of the database, by table."""
    with engine.connect() as connection:
        return {
            table.name: sorted((tuple(row) for row in connection.execute(select(table))), key=repr)
            for table in Base.metadata.sorted_tables
        }


@pytest.mark.parametrize("role", list(Role))
@pytest.mark.parametrize("name", LOCKED_CALLS)
def test_refuses_the_shared_demo_account_and_changes_nothing(
    client: TestClient,
    engine: Engine,
    path_of: Callable[[LockedCall], str],
    name: str,
    role: Role,
) -> None:
    call = LOCKED_CALLS[name]
    set_visitor_role(engine, role)
    headers = open_demo(client)
    before = rows_of(engine)

    response = client.request(call.method, path_of(call), json=call.body, headers=headers)

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="demo-account-locked")
    assert response.json()["detail"] == call.lock
    assert rows_of(engine) == before


def test_sends_no_email_to_a_refused_invitation(client: TestClient, engine: Engine) -> None:
    set_visitor_role(engine, Role.ADMIN)
    call = LOCKED_CALLS["invitation"]

    client.post(call.path, json=call.body, headers=open_demo(client))

    with Session(engine) as session:
        payloads = session.scalars(select(Job.payload)).all()
    assert [payload for payload in payloads if STRANGER_EMAIL in str(payload)] == []


@pytest.mark.parametrize("name", TEAM_AND_NETWORK_CALLS)
def test_an_admin_who_is_not_the_shared_account_keeps_every_action(
    client: TestClient, engine: Engine, path_of: Callable[[LockedCall], str], name: str
) -> None:
    call = LOCKED_CALLS[name]
    headers = headers_of_camille(client, engine)
    before = rows_of(engine)

    response = client.request(call.method, path_of(call), json=call.body, headers=headers)

    assert response.is_success
    assert rows_of(engine) != before


def test_a_connection_of_the_demo_started_before_connects_nothing(
    client: TestClient, engine: Engine
) -> None:
    set_visitor_role(engine, Role.ADMIN)
    started = client.post("/accounts/connect/linkedin", headers=headers_of_camille(client, engine))
    visitor = select(User.id).where(User.email == DEMO_VISITOR_EMAIL).scalar_subquery()
    with engine.begin() as connection:
        connection.execute(update(AccountConnection).values(user_id=visitor))
    accounts = rows_of(engine)["social_accounts"]

    parts = urlsplit(started.json()["authorize_url"])
    query = {key: values[0] for key, values in parse_qs(parts.query).items()}
    callback = client.get(parts.path, params=query)
    page = client.get(callback.headers["location"])

    assert page.status_code == HTTPStatus.SEE_OTHER
    location = page.headers["location"]
    assert location == f"{LOCAL_WEB_APP_URL}/comptes?echec=erreur"
    assert rows_of(engine)["social_accounts"] == accounts
