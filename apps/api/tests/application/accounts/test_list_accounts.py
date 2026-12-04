"""Tests of the listing of the social accounts of a workspace, on in-memory doubles."""

import uuid

import pytest

from fanal.application.accounts.list_accounts import list_accounts
from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, admin of Maison Lumen."""


@pytest.fixture
def fakes() -> FakePostServices:
    """Doubles of the test, with the account of Camille Roux, admin of Maison Lumen."""
    fakes = FakePostServices()
    fakes.auth.accounts.add_user(email=CAMILLE_EMAIL)
    return fakes


@pytest.fixture
def camille(fakes: FakePostServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.auth.accounts.users[CAMILLE_EMAIL]


async def test_lists_the_accounts_in_the_order_of_the_networks_then_by_name(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    fakes.posts.add_account(
        workspace_id=workspace_id,
        network=Network.YOUTUBE,
        display_name="Lumen Atelier",
        status=AccountStatus.EXPIRED,
    )
    fakes.posts.add_account(workspace_id=workspace_id, network=Network.FACEBOOK)
    fakes.posts.add_account(
        workspace_id=workspace_id, network=Network.FACEBOOK, display_name="Lumen Boutique"
    )

    accounts = await list_accounts(caller=caller_of(camille), services=fakes.account_services)

    assert [(account.network, account.display_name) for account in accounts] == [
        (Network.FACEBOOK, "Lumen Boutique"),
        (Network.FACEBOOK, "Maison Lumen"),
        (Network.YOUTUBE, "Lumen Atelier"),
        (Network.X, "Maison Lumen"),
    ]
    assert accounts[2].status is AccountStatus.EXPIRED


async def test_a_workspace_without_account_lists_none(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    assert await list_accounts(caller=caller_of(camille), services=fakes.account_services) == []


async def test_a_viewer_reads_the_accounts(fakes: FakePostServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    fakes.posts.add_account(workspace_id=workspace_id, network=Network.LINKEDIN)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_id, role=Role.VIEWER
    )

    accounts = await list_accounts(caller=caller_of(viewer), services=fakes.account_services)

    assert [account.network for account in accounts] == [Network.LINKEDIN]


async def test_hides_the_accounts_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    assert await list_accounts(caller=caller_of(other), services=fakes.account_services) == []


async def test_refuses_a_token_of_an_account_that_no_longer_exists(
    fakes: FakePostServices,
) -> None:
    ghost = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError, match="no account"):
        await list_accounts(caller=ghost, services=fakes.account_services)


async def test_refuses_a_user_without_workspace(fakes: FakePostServices) -> None:
    loner = fakes.auth.accounts.add_user(email="solo@exemple.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await list_accounts(caller=caller_of(loner), services=fakes.account_services)
