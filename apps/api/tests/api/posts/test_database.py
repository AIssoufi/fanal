"""Tests of the routes of the posts on Postgres: a whole draft cycle, and the isolation of the
workspaces, which no post nor account crosses."""

import uuid
from collections.abc import Iterator
from dataclasses import dataclass, replace
from http import HTTPStatus

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, delete, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.models import Membership, Post, SocialAccount, User
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, FixedClock

pytestmark = pytest.mark.database

TABLES = "users, workspaces"
"""Tables that the tests empty, the others with them (`CASCADE`)."""


@dataclass(frozen=True)
class Member:
    """Member of a workspace signed in through the API."""

    headers: dict[str, str]
    """Header of their access token."""
    workspace_id: uuid.UUID
    account_id: uuid.UUID
    """Id of the X account of their workspace."""


@pytest.fixture(scope="module")
def posts_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("posts")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, posts_engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = posts_engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL) as test_client:
            yield test_client
    finally:
        with posts_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


@pytest.fixture
def db(posts_engine: Engine) -> Iterator[Session]:
    """Session that reads and prepares the rows of the application."""
    with Session(posts_engine) as session:
        yield session


def sign_up(client: TestClient, db: Session, *, email: str, workspace: str) -> Member:
    """Sign up the admin of a new workspace, and connect an X account to the workspace."""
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
    user = db.scalars(select(User).where(User.email == email)).one()
    workspace_id = db.scalars(
        select(Membership.workspace_id).where(Membership.user_id == user.id)
    ).one()
    account = SocialAccount(
        workspace_id=workspace_id, network=Network.X, display_name=workspace, handle="@marque"
    )
    db.add(account)
    db.commit()
    return Member(
        headers={"Authorization": f"Bearer {response.json()['access_token']}"},
        workspace_id=workspace_id,
        account_id=account.id,
    )


def test_writes_lists_changes_and_deletes_a_draft(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")

    created = client.post(
        "/posts",
        json={
            "title": "Live depuis l’atelier",
            "body": "Rendez-vous jeudi.",
            "scheduled_at": "2026-12-04T17:30:00+01:00",
            "account_ids": [str(camille.account_id)],
        },
        headers=camille.headers,
    )
    post_id = created.json()["id"]
    listed = client.get(
        "/posts", params={"status": "draft", "network": "x", "q": "LIVE"}, headers=camille.headers
    )
    changed = client.patch(
        f"/posts/{post_id}",
        json={"title": None, "account_ids": []},
        headers=camille.headers,
    )
    deleted = client.delete(f"/posts/{post_id}", headers=camille.headers)

    assert created.status_code == HTTPStatus.CREATED
    assert created.json()["scheduled_at"] == "2026-12-04T16:30:00Z"
    assert created.json()["targets"][0]["handle"] == "@marque"
    assert [post["id"] for post in listed.json()["items"]] == [post_id]
    assert (changed.json()["title"], changed.json()["targets"]) == (None, [])
    assert changed.json()["body"] == "Rendez-vous jeudi."
    assert deleted.status_code == HTTPStatus.NO_CONTENT
    assert db.scalars(select(Post)).all() == []


def test_keeps_each_workspace_to_itself(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    ines = sign_up(client, db, email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = client.post(
        "/posts",
        json={"title": "Atelier Morel", "account_ids": [str(ines.account_id)]},
        headers=ines.headers,
    ).json()["id"]

    listed = client.get("/posts", headers=camille.headers)
    changed = client.patch(f"/posts/{theirs}", json={"body": "Piraté."}, headers=camille.headers)
    deleted = client.delete(f"/posts/{theirs}", headers=camille.headers)
    on_their_account = client.post(
        "/posts", json={"account_ids": [str(ines.account_id)]}, headers=camille.headers
    )

    assert listed.json() == {"items": []}
    assert_problem(changed, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert_problem(deleted, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert_problem(
        on_their_account, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request"
    )
    kept = client.get("/posts", headers=ines.headers).json()["items"]
    assert [(post["id"], post["body"]) for post in kept] == [(theirs, "")]


def test_lets_a_viewer_read_but_not_write(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    lea = sign_up(client, db, email="lea@maisonlumen.fr", workspace="Brouillon de Léa")
    lea_id = db.scalars(select(User.id).where(User.email == "lea@maisonlumen.fr")).one()
    db.execute(delete(Membership).where(Membership.user_id == lea_id))
    db.add(Membership(workspace_id=camille.workspace_id, user_id=lea_id, role=Role.VIEWER))
    db.commit()
    client.post("/posts", json={"title": "Bonne année 2027"}, headers=camille.headers)

    listed = client.get("/posts", headers=lea.headers)
    created = client.post("/posts", json={}, headers=lea.headers)

    assert [post["title"] for post in listed.json()["items"]] == ["Bonne année 2027"]
    assert_problem(created, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
