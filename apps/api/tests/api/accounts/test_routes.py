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
from fanal.domain.social_accounts import AccountSettings, AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of, member_headers
from tests.api.utils import assert_problem
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.posts.fakes import FakePostServices, workspace_of

NO_SETTINGS = {"slots": [], "signature": "", "requires_review": False}
"""Settings of an account that never changed them."""

MOCKUP_CHANGE = {
    "display_name": "  Maison Lumen  ",
    "slots": ["18:00", "09:30", "12:00", "09:30"],
    "signature": " Maison Lumen, atelier de luminaires · #maisonlumen ",
    "requires_review": True,
}
"""Change of the AccountSettings mockup, with blanks and a slot given twice."""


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
                "settings": NO_SETTINGS,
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
                "settings": NO_SETTINGS,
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


def test_changes_the_name_in_fanal_and_the_settings_of_an_account(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    facebook = post_fakes.posts.add_account(
        workspace_id=workspace_of(camille), network=Network.FACEBOOK, display_name="Ancien nom"
    )

    response = client.patch(
        f"/accounts/{facebook.id}", json=MOCKUP_CHANGE, headers=headers_of(fakes, camille)
    )

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "id": str(facebook.id),
        "network": "facebook",
        "display_name": "Maison Lumen",
        "handle": "@maisonlumen",
        "status": "connected",
        "expires_at": None,
        "published_this_month": 0,
        "scheduled": 0,
        "settings": {
            "slots": ["09:30", "12:00", "18:00"],
            "signature": "Maison Lumen, atelier de luminaires · #maisonlumen",
            "requires_review": True,
        },
    }


@pytest.mark.parametrize("body", [{}, {"display_name": None, "slots": None, "signature": None}])
def test_keeps_the_values_left_out_or_null(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    body: dict[str, object],
) -> None:
    settings = AccountSettings(slots=("09:30",), signature="À bientôt", requires_review=True)
    x = post_fakes.posts.add_account(
        workspace_id=workspace_of(camille), network=Network.X, settings=settings
    )

    response = client.patch(f"/accounts/{x.id}", json=body, headers=headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.OK
    assert response.json()["display_name"] == "Maison Lumen"
    assert response.json()["settings"] == {
        "slots": ["09:30"],
        "signature": "À bientôt",
        "requires_review": True,
    }


@pytest.mark.parametrize(
    "body",
    [
        {"display_name": ""},
        {"display_name": "   "},
        {"display_name": "a" * 121},
        {"slots": ["9:30"]},
        {"slots": ["24:00"]},
        {"slots": ["12:60"]},
        {"slots": ["09:30:00"]},
        {"slots": [930]},
        {"slots": "09:30"},
        {"slots": [f"{hour:02d}:00" for hour in range(13)]},
        {"signature": "a" * 201},
        {"requires_review": "peut-être"},
    ],
)
def test_refuses_settings_out_of_their_limits(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    body: dict[str, object],
) -> None:
    x = post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)

    response = client.patch(f"/accounts/{x.id}", json=body, headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert (x.display_name, x.settings) == ("Maison Lumen", AccountSettings())


def test_takes_a_signature_at_its_limit_once_its_blanks_removed(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    x = post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)
    signature = "a" * 200

    response = client.patch(
        f"/accounts/{x.id}",
        json={"signature": f"  {signature}  ", "slots": ["00:00", "23:59"]},
        headers=headers_of(fakes, camille),
    )

    assert response.status_code == HTTPStatus.OK
    assert response.json()["settings"]["signature"] == signature
    assert response.json()["settings"]["slots"] == ["00:00", "23:59"]


def test_disconnects_an_account_which_leaves_the_list(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    x = post_fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    post = post_fakes.posts.add_post(
        workspace_id=workspace_id,
        status=PostStatus.SCHEDULED,
        accounts=[x],
        updated_at=fakes.clock.now(),
    )
    headers = headers_of(fakes, camille)

    response = client.delete(f"/accounts/{x.id}", headers=headers)

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert response.content == b""
    assert client.get("/accounts", headers=headers).json() == {"items": []}
    assert (post.status, post.account_ids) == (PostStatus.DRAFT, [])
    gone = client.delete(f"/accounts/{x.id}", headers=headers)
    assert_problem(gone, status=HTTPStatus.NOT_FOUND, code="account-not-found")
    changed = client.patch(f"/accounts/{x.id}", json={}, headers=headers)
    assert_problem(changed, status=HTTPStatus.NOT_FOUND, code="account-not-found")


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
def test_only_an_admin_changes_or_disconnects_an_account(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    role: Role,
) -> None:
    x = post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)
    headers = member_headers(fakes, post_fakes, owner=camille, role=role)

    changed = client.patch(f"/accounts/{x.id}", json={"display_name": "Pris"}, headers=headers)
    removed = client.delete(f"/accounts/{x.id}", headers=headers)

    assert_problem(changed, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert_problem(removed, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert (x.display_name, x.status) == ("Maison Lumen", AccountStatus.CONNECTED)


def test_finds_no_account_of_another_workspace(
    client: TestClient, fakes: FakeServices, post_fakes: FakePostServices, camille: FakeUser
) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = post_fakes.posts.add_account(workspace_id=workspace_of(other), network=Network.X)
    headers = headers_of(fakes, camille)

    changed = client.patch(f"/accounts/{theirs.id}", json={"display_name": "Pris"}, headers=headers)
    removed = client.delete(f"/accounts/{theirs.id}", headers=headers)

    assert_problem(changed, status=HTTPStatus.NOT_FOUND, code="account-not-found")
    assert_problem(removed, status=HTTPStatus.NOT_FOUND, code="account-not-found")
    assert (theirs.display_name, theirs.status) == ("Maison Lumen", AccountStatus.CONNECTED)


@pytest.mark.parametrize("method", ["PATCH", "DELETE"])
def test_refuses_an_id_that_is_not_a_uuid(
    client: TestClient, fakes: FakeServices, camille: FakeUser, method: str
) -> None:
    response = client.request(
        method, "/accounts/pas-un-id", json={}, headers=headers_of(fakes, camille)
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


@pytest.mark.parametrize("method", ["PATCH", "DELETE"])
def test_changing_an_account_needs_a_valid_access_token(
    client: TestClient, post_fakes: FakePostServices, camille: FakeUser, method: str
) -> None:
    x = post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)

    response = client.request(method, f"/accounts/{x.id}", json={})

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")
