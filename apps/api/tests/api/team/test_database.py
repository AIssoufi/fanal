"""Tests of the routes of the team on Postgres: a whole invitation, from the e-mail to the
session of the new member, the change of their role, a request of the editor role, and the
isolation of the workspaces."""

from collections.abc import Iterator
from dataclasses import replace
from http import HTTPStatus

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.models import Invitation, Job, Membership
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, FixedClock

pytestmark = pytest.mark.database

TABLES = "users, workspaces, auth_attempts, jobs"
"""Tables that the tests empty, the others with them (`CASCADE`)."""

LEA_EMAIL = "lea@maisonlumen.fr"


@pytest.fixture(scope="module")
def team_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("team")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, team_engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = team_engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL) as test_client:
            yield test_client
    finally:
        with team_engine.begin() as connection:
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


def sent_token(engine: Engine, email: str) -> str:
    """Return the token of the last invitation e-mail queued for an address."""
    with Session(engine) as session:
        payloads = session.scalars(select(Job.payload).order_by(Job.created_at)).all()
    tokens = [payload["token"] for payload in payloads if payload.get("to") == email]
    assert tokens, f"No invitation e-mail to {email}."
    token = tokens[-1]
    assert isinstance(token, str)
    return token


def test_invites_lea_who_joins_and_changes_role(team_engine: Engine, client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")

    sent = client.post(
        "/invitations",
        json={"email": LEA_EMAIL, "role": "editor", "requires_review": True},
        headers=camille,
    )
    assert sent.status_code == HTTPStatus.CREATED
    token = sent_token(team_engine, LEA_EMAIL)
    preview = client.get(f"/invitations/{token}")
    assert preview.json() == {
        "email": LEA_EMAIL,
        "workspace_name": "Maison Lumen",
        "invited_by": "Camille Roux",
        "role": "editor",
        "requires_review": True,
        "expires_at": "2026-12-10T09:00:00Z",
        "has_account": False,
    }

    accepted = client.post(
        f"/invitations/{token}/accept", json={"name": "Léa Moreau", "password": PASSWORD}
    )
    assert accepted.status_code == HTTPStatus.OK
    assert accepted.json()["workspace"]["role"] == "editor"
    lea = {"Authorization": f"Bearer {accepted.json()['access_token']}"}
    assert_problem(
        client.post(
            f"/invitations/{token}/accept", json={"name": "Léa Moreau", "password": PASSWORD}
        ),
        status=HTTPStatus.NOT_FOUND,
        code="invitation-not-found",
    )

    members = client.get("/members", headers=lea).json()["items"]
    assert [(m["email"], m["role"], m["requires_review"]) for m in members] == [
        ("camille@maisonlumen.fr", "admin", False),
        (LEA_EMAIL, "editor", True),
    ]
    lea_id = members[1]["user_id"]
    changed = client.patch(f"/members/{lea_id}", json={"role": "admin"}, headers=camille)
    assert (changed.json()["role"], changed.json()["requires_review"]) == ("admin", False)
    camille_id = members[0]["user_id"]
    stepped_down = client.patch(f"/members/{camille_id}", json={"role": "viewer"}, headers=lea)
    assert stepped_down.json()["role"] == "viewer"
    assert_problem(
        client.patch(f"/members/{lea_id}", json={"role": "editor"}, headers=lea),
        status=HTTPStatus.CONFLICT,
        code="last-admin",
    )


def queued_templates(engine: Engine, email: str) -> list[object]:
    """Return the templates of the e-mails queued for an address, oldest first."""
    with Session(engine) as session:
        payloads = session.scalars(select(Job.payload).order_by(Job.created_at)).all()
    return [payload.get("template") for payload in payloads if payload.get("to") == email]


def test_sends_the_request_of_a_viewer_and_tells_her_new_role(
    team_engine: Engine, client: TestClient
) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    client.post(
        "/invitations",
        json={"email": LEA_EMAIL, "role": "viewer", "requires_review": False},
        headers=camille,
    )
    accepted = client.post(
        f"/invitations/{sent_token(team_engine, LEA_EMAIL)}/accept",
        json={"name": "Léa Moreau", "password": PASSWORD},
    )
    lea = {"Authorization": f"Bearer {accepted.json()['access_token']}"}

    for _ in range(3):
        sent = client.post("/access-requests", headers=lea)
        assert sent.status_code == HTTPStatus.ACCEPTED
        assert sent.json() == {"admin_name": "Camille Roux"}
    assert_problem(
        client.post("/access-requests", headers=lea),
        status=HTTPStatus.TOO_MANY_REQUESTS,
        code="too-many-attempts",
    )
    assert queued_templates(team_engine, "camille@maisonlumen.fr") == ["access_request"] * 3
    with Session(team_engine) as session:
        kinds = session.scalars(text("SELECT kind FROM auth_attempts")).all()
    assert kinds.count("access_request_by_user") == 3

    members = client.get("/members", headers=lea).json()["items"]
    client.patch(f"/members/{members[1]['user_id']}", json={"role": "editor"}, headers=camille)
    assert queued_templates(team_engine, LEA_EMAIL) == ["invitation", "role_changed"]
    assert_problem(
        client.post("/access-requests", headers=lea),
        status=HTTPStatus.CONFLICT,
        code="access-not-needed",
    )


def test_replaces_the_pending_invitation(team_engine: Engine, client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    body = {"email": LEA_EMAIL, "role": "viewer"}

    client.post("/invitations", json={**body, "email": "paul@maisonlumen.fr"}, headers=camille)
    client.post("/invitations", json=body, headers=camille)
    first = sent_token(team_engine, LEA_EMAIL)
    client.post("/invitations", json={**body, "role": "editor"}, headers=camille)
    second = sent_token(team_engine, LEA_EMAIL)

    with Session(team_engine) as session:
        rows = session.execute(select(Invitation.email, Invitation.role)).all()
    assert sorted(tuple(row) for row in rows) == [
        (LEA_EMAIL, "editor"),
        ("paul@maisonlumen.fr", "viewer"),
    ]
    assert_problem(
        client.get(f"/invitations/{first}"),
        status=HTTPStatus.NOT_FOUND,
        code="invitation-not-found",
    )
    assert client.get(f"/invitations/{second}").json()["role"] == "editor"


def test_keeps_each_workspace_to_itself(team_engine: Engine, client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    nina = sign_up(client, email="nina@atelier-nord.fr", workspace="Atelier Nord")
    camille_id = client.get("/members", headers=camille).json()["items"][0]["user_id"]

    nina_team = client.get("/members", headers=nina).json()["items"]

    assert [member["email"] for member in nina_team] == ["nina@atelier-nord.fr"]
    assert_problem(
        client.patch(f"/members/{camille_id}", json={"role": "viewer"}, headers=nina),
        status=HTTPStatus.NOT_FOUND,
        code="member-not-found",
    )
    assert_problem(
        client.post(
            "/invitations", json={"email": "camille@maisonlumen.fr", "role": "viewer"}, headers=nina
        ),
        status=HTTPStatus.CONFLICT,
        code="member-elsewhere",
    )


def test_changes_the_member_of_one_workspace_only(team_engine: Engine, client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    nina = sign_up(client, email="nina@atelier-nord.fr", workspace="Atelier Nord")
    nina_id = client.get("/members", headers=nina).json()["items"][0]["user_id"]
    me = client.post(
        "/auth/login", json={"email": "camille@maisonlumen.fr", "password": PASSWORD}
    ).json()
    with Session(team_engine) as session, session.begin():
        session.add(
            Membership(workspace_id=me["workspace"]["id"], user_id=nina_id, role=Role.VIEWER)
        )

    changed = client.patch(f"/members/{nina_id}", json={"role": "editor"}, headers=camille)

    assert changed.json()["role"] == "editor"
    nina_team = client.get("/members", headers=nina).json()["items"]
    assert [member["role"] for member in nina_team] == ["admin"]
