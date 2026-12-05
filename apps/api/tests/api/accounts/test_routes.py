"""Tests of the route of the social accounts on in-memory doubles: the access token, the body
with the activity of the month, and the isolation of the workspaces.

The tests of `tests/api/posts/test_database.py` run it on Postgres.
"""

from http import HTTPStatus

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.api.accounts.dependencies import get_account_services
from fanal.domain.posts import PostStatus
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of, member_headers
from tests.api.utils import assert_problem
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.posts.fakes import FakePostServices, workspace_of


@pytest.fixture
def post_fakes(fakes: FakeServices) -> FakePostServices:
    """Doubles of the social accounts, on the accounts of the doubles of the authentication."""
    return FakePostServices(auth=fakes)


@pytest.fixture
def client(auth_client: TestClient, post_fakes: FakePostServices) -> TestClient:
    """Client of an application whose use case of the social accounts runs on the doubles."""
    app = auth_client.app
    assert isinstance(app, FastAPI)
    app.dependency_overrides[get_account_services] = lambda: post_fakes.account_services
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.accounts.add_user(email="camille@maisonlumen.fr")


def test_lists_the_accounts_without_their_tokens(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    x = post_fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    tiktok = post_fakes.posts.add_account(
        workspace_id=workspace_id,
        network=Network.TIKTOK,
        handle="@maisonlumen.atelier",
        status=AccountStatus.EXPIRED,
    )
    now = fakes.clock.now()
    published = post_fakes.posts.add_post(
        workspace_id=workspace_id, status=PostStatus.PUBLISHED, accounts=[tiktok], updated_at=now
    )
    post_fakes.posts.publish_target(published, tiktok, published_at=now)
    post_fakes.posts.add_post(
        workspace_id=workspace_id, status=PostStatus.SCHEDULED, accounts=[x], updated_at=now
    )

    response = client.get("/accounts", headers=headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "items": [
            {
                "id": str(tiktok.id),
                "network": "tiktok",
                "display_name": "Maison Lumen",
                "handle": "@maisonlumen.atelier",
                "status": "expired",
                "expires_at": None,
                "published_this_month": 1,
                "scheduled": 0,
            },
            {
                "id": str(x.id),
                "network": "x",
                "display_name": "Maison Lumen",
                "handle": "@maisonlumen",
                "status": "connected",
                "expires_at": None,
                "published_this_month": 0,
                "scheduled": 1,
            },
        ]
    }


def test_a_viewer_reads_the_accounts(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.LINKEDIN)
    headers = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    response = client.get("/accounts", headers=headers)

    assert [account["network"] for account in response.json()["items"]] == ["linkedin"]


def test_hides_the_accounts_of_another_workspace(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.get("/accounts", headers=headers_of(fakes, other))

    assert response.json() == {"items": []}


@pytest.mark.parametrize("authorization", [None, "Bearer jeton-invalide", "Basic abc"])
def test_needs_a_valid_access_token(client: TestClient, authorization: str | None) -> None:
    headers = {} if authorization is None else {"Authorization": authorization}

    response = client.get("/accounts", headers=headers)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_refuses_a_user_without_workspace(client: TestClient, fakes: FakeServices) -> None:
    alone = fakes.accounts.add_user(email="seul@exemple.fr", workspace=None)

    response = client.get("/accounts", headers=headers_of(fakes, alone))

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="no-workspace")
