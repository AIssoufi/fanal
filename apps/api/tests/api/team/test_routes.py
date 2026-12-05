"""Tests of the routes of the team, on in-memory doubles: the bodies, the statuses and the
problems that the use cases answer."""

from http import HTTPStatus

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.team.dependencies import get_team_services
from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of
from tests.api.utils import assert_problem
from tests.application.auth.fakes import PASSWORD, FakeServices, FakeUser
from tests.application.team.fakes import (
    INVITATION_TOKEN,
    LEA_EMAIL,
    FakeTeamServices,
    workspace_of,
)

LEA = {"email": "Lea@MaisonLumen.fr", "role": "editor", "requires_review": True}
"""Body of the invitation of the InviteMember mockup."""


@pytest.fixture
def team_fakes(fakes: FakeServices) -> FakeTeamServices:
    """Doubles of the team, on the accounts of the doubles of the authentication."""
    return FakeTeamServices(auth=fakes)


@pytest.fixture
def client(auth_client: TestClient, team_fakes: FakeTeamServices) -> TestClient:
    """Client of an application whose use cases of the team run on the doubles."""
    app = auth_client.app
    assert isinstance(app, FastAPI)
    app.dependency_overrides[get_team_services] = lambda: team_fakes.services
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.accounts.add_user(email="camille@maisonlumen.fr")


@pytest.fixture
def hugo(team_fakes: FakeTeamServices, camille: FakeUser) -> FakeUser:
    """Hugo Martin, editor of Maison Lumen whose posts go through a review."""
    return team_fakes.add_member(
        email="hugo@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=Role.EDITOR,
        requires_review=True,
    )


def test_lists_the_members(
    client: TestClient, fakes: FakeServices, camille: FakeUser, hugo: FakeUser
) -> None:
    response = client.get("/members", headers=headers_of(fakes, hugo))

    assert response.status_code == HTTPStatus.OK
    items = response.json()["items"]
    assert [(item["name"], item["role"], item["requires_review"]) for item in items] == [
        ("Camille Roux", "admin", False),
        ("Hugo Martin", "editor", True),
    ]
    assert set(items[0]) == {"user_id", "name", "email", "role", "requires_review", "joined_at"}
    assert items[1]["user_id"] == str(hugo.id)


def test_asks_for_a_session(client: TestClient) -> None:
    assert_problem(
        client.get("/members"), status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token"
    )


def test_changes_a_member(
    client: TestClient, fakes: FakeServices, camille: FakeUser, hugo: FakeUser
) -> None:
    response = client.patch(
        f"/members/{hugo.id}",
        json={"requires_review": False},
        headers=headers_of(fakes, camille),
    )

    assert response.status_code == HTTPStatus.OK
    assert (response.json()["role"], response.json()["requires_review"]) == ("editor", False)


def test_refuses_a_change_by_an_editor(
    client: TestClient, fakes: FakeServices, camille: FakeUser, hugo: FakeUser
) -> None:
    response = client.patch(
        f"/members/{camille.id}", json={"role": "viewer"}, headers=headers_of(fakes, hugo)
    )

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")


def test_refuses_an_unknown_member(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    other = fakes.accounts.add_user(email="nina@atelier-nord.fr", workspace="Atelier Nord")

    response = client.patch(
        f"/members/{other.id}", json={"role": "viewer"}, headers=headers_of(fakes, camille)
    )

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="member-not-found")


def test_keeps_the_last_admin(client: TestClient, fakes: FakeServices, camille: FakeUser) -> None:
    response = client.patch(
        f"/members/{camille.id}", json={"role": "editor"}, headers=headers_of(fakes, camille)
    )

    assert_problem(response, status=HTTPStatus.CONFLICT, code="last-admin")


@pytest.mark.parametrize(
    ("path", "body"),
    [
        ("/members/not-an-id", {"role": "viewer"}),
        ("/members/6f1c2b9e-3d4a-4f5b-8c7d-9e0a1b2c3d4e", {"role": "owner"}),
        ("/members/6f1c2b9e-3d4a-4f5b-8c7d-9e0a1b2c3d4e", {"requires_review": "souvent"}),
    ],
)
def test_refuses_a_malformed_change(
    client: TestClient, fakes: FakeServices, camille: FakeUser, path: str, body: object
) -> None:
    response = client.patch(path, json=body, headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_invites_a_member(
    client: TestClient, fakes: FakeServices, team_fakes: FakeTeamServices, camille: FakeUser
) -> None:
    response = client.post("/invitations", json=LEA, headers=headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.CREATED
    assert response.json() == {
        "email": LEA_EMAIL,
        "role": "editor",
        "requires_review": True,
        "expires_at": "2026-12-10T09:00:00Z",
    }
    assert [job.payload["to"] for job in fakes.jobs.jobs] == [LEA_EMAIL]
    assert len(team_fakes.invitations.invitations) == 1


def test_refuses_to_invite_a_member(
    client: TestClient, fakes: FakeServices, camille: FakeUser, hugo: FakeUser
) -> None:
    response = client.post(
        "/invitations",
        json={**LEA, "email": hugo.email},
        headers=headers_of(fakes, camille),
    )

    assert_problem(response, status=HTTPStatus.CONFLICT, code="already-member")


def test_refuses_to_invite_a_member_of_another_workspace(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    fakes.accounts.add_user(email=LEA_EMAIL, workspace="Atelier Nord")

    response = client.post("/invitations", json=LEA, headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.CONFLICT, code="member-elsewhere")


def test_refuses_an_invitation_by_an_editor(
    client: TestClient, fakes: FakeServices, hugo: FakeUser
) -> None:
    response = client.post("/invitations", json=LEA, headers=headers_of(fakes, hugo))

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")


@pytest.mark.parametrize(
    "body",
    [
        {**LEA, "email": "lea@maisonlumen"},
        {**LEA, "email": ""},
        {**LEA, "role": "owner"},
        {"role": "editor"},
    ],
)
def test_refuses_a_malformed_invitation(
    client: TestClient, fakes: FakeServices, camille: FakeUser, body: object
) -> None:
    response = client.post("/invitations", json=body, headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_reads_an_invitation_without_a_session(
    client: TestClient, team_fakes: FakeTeamServices, camille: FakeUser
) -> None:
    team_fakes.invitations.add(workspace_id=workspace_of(camille), invited_by_id=camille.id)

    response = client.get(f"/invitations/{INVITATION_TOKEN}")

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "email": LEA_EMAIL,
        "workspace_name": "Maison Lumen",
        "invited_by": "Camille Roux",
        "role": "editor",
        "requires_review": True,
        "expires_at": "2026-12-10T09:00:00Z",
        "has_account": False,
    }


def test_refuses_an_unknown_invitation(client: TestClient) -> None:
    assert_problem(
        client.get("/invitations/inconnu"),
        status=HTTPStatus.NOT_FOUND,
        code="invitation-not-found",
    )
    assert_problem(
        client.post("/invitations/inconnu/accept", json={"name": "Léa", "password": PASSWORD}),
        status=HTTPStatus.NOT_FOUND,
        code="invitation-not-found",
    )


def test_refuses_a_token_too_long(client: TestClient) -> None:
    response = client.get(f"/invitations/{'a' * 65}")

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_accepts_an_invitation_and_opens_a_session(
    client: TestClient, team_fakes: FakeTeamServices, camille: FakeUser
) -> None:
    team_fakes.invitations.add(workspace_id=workspace_of(camille))

    response = client.post(
        f"/invitations/{INVITATION_TOKEN}/accept",
        json={"name": "Léa Moreau", "password": PASSWORD},
    )

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert body["user"]["email"] == LEA_EMAIL
    assert body["workspace"] == {
        "id": str(workspace_of(camille)),
        "name": "Maison Lumen",
        "role": "editor",
        "requires_review": True,
    }
    assert REFRESH_COOKIE_NAME in response.cookies


def test_tells_the_rules_that_a_new_account_breaks(
    client: TestClient, team_fakes: FakeTeamServices, camille: FakeUser
) -> None:
    team_fakes.invitations.add(workspace_id=workspace_of(camille))

    response = client.post(
        f"/invitations/{INVITATION_TOKEN}/accept", json={"name": " ", "password": "lanterne"}
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    errors = [(error["field"], error["code"]) for error in response.json()["errors"]]
    assert errors == [("name", "blank_name"), ("password", "password_rules")]


def test_refuses_a_wrong_password_of_an_account(
    client: TestClient, fakes: FakeServices, team_fakes: FakeTeamServices, camille: FakeUser
) -> None:
    fakes.accounts.add_user(email=LEA_EMAIL, workspace=None)
    team_fakes.invitations.add(workspace_id=workspace_of(camille))

    response = client.post(
        f"/invitations/{INVITATION_TOKEN}/accept", json={"password": "Mauvais2026"}
    )

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-credentials")


@pytest.mark.parametrize(
    "body",
    [{"name": "Léa"}, {"name": "Léa", "password": ""}, {"name": 42, "password": PASSWORD}],
)
def test_refuses_a_malformed_acceptance(
    client: TestClient, team_fakes: FakeTeamServices, camille: FakeUser, body: object
) -> None:
    team_fakes.invitations.add(workspace_id=workspace_of(camille))

    response = client.post(f"/invitations/{INVITATION_TOKEN}/accept", json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


@pytest.fixture
def ines(team_fakes: FakeTeamServices, camille: FakeUser) -> FakeUser:
    """Inès Leroy, viewer of Maison Lumen."""
    return team_fakes.add_member(
        email="ines@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=Role.VIEWER,
        name="Inès Leroy",
    )


def test_sends_a_request_of_the_editor_role(
    client: TestClient, fakes: FakeServices, team_fakes: FakeTeamServices, ines: FakeUser
) -> None:
    response = client.post("/access-requests", headers=headers_of(fakes, ines))

    assert response.status_code == HTTPStatus.ACCEPTED
    assert response.json() == {"admin_name": "Camille Roux"}
    [job] = team_fakes.auth.jobs.jobs
    assert job.payload["template"] == "access_request"


def test_refuses_a_request_of_an_editor(
    client: TestClient, fakes: FakeServices, hugo: FakeUser
) -> None:
    assert_problem(
        client.post("/access-requests", headers=headers_of(fakes, hugo)),
        status=HTTPStatus.CONFLICT,
        code="access-not-needed",
    )


def test_refuses_a_request_without_an_admin(
    client: TestClient,
    fakes: FakeServices,
    camille: FakeUser,
    ines: FakeUser,
) -> None:
    camille.workspaces = [
        (workspace, name, Role.EDITOR) for workspace, name, _ in camille.workspaces
    ]

    assert_problem(
        client.post("/access-requests", headers=headers_of(fakes, ines)),
        status=HTTPStatus.CONFLICT,
        code="no-admin",
    )


def test_makes_the_fourth_request_of_a_day_wait(
    client: TestClient, fakes: FakeServices, ines: FakeUser
) -> None:
    headers = headers_of(fakes, ines)
    for _ in range(3):
        assert client.post("/access-requests", headers=headers).status_code == HTTPStatus.ACCEPTED

    response = client.post("/access-requests", headers=headers)

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")
    assert response.headers["Retry-After"] == str(24 * 60 * 60)


def test_asks_for_a_session_to_request_the_editor_role(client: TestClient) -> None:
    assert_problem(
        client.post("/access-requests"),
        status=HTTPStatus.UNAUTHORIZED,
        code="invalid-access-token",
    )
