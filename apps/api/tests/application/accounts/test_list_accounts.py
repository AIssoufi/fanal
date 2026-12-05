"""Tests of the listing of the social accounts of a workspace and of their activity of the month,
on in-memory doubles."""

import uuid
from datetime import UTC, datetime, timedelta

import pytest

from fanal.application.accounts.list_accounts import list_accounts
from fanal.application.accounts.ports import AccountActivity
from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.domain.posts import PostStatus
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

    assert [(item.account.network, item.account.display_name) for item in accounts] == [
        (Network.FACEBOOK, "Lumen Boutique"),
        (Network.FACEBOOK, "Maison Lumen"),
        (Network.YOUTUBE, "Lumen Atelier"),
        (Network.X, "Maison Lumen"),
    ]
    assert accounts[2].account.status is AccountStatus.EXPIRED
    assert {item.activity for item in accounts} == {AccountActivity()}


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

    assert [item.account.network for item in accounts] == [Network.LINKEDIN]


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


MONTH_START = datetime(2026, 11, 30, 23, 0, tzinfo=UTC)
"""1 December 2026 at midnight in Paris, the start of the month of the clock of the tests."""


async def test_counts_the_posts_published_this_month_and_the_scheduled_ones(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    linkedin = fakes.posts.add_account(workspace_id=workspace_id, network=Network.LINKEDIN)
    x = fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    quiet = fakes.posts.add_account(workspace_id=workspace_id, network=Network.YOUTUBE)
    now = fakes.auth.clock.now()
    for published_at in (
        MONTH_START,
        MONTH_START + timedelta(days=1),
        MONTH_START - timedelta(seconds=1),
    ):
        post = fakes.posts.add_post(
            workspace_id=workspace_id,
            status=PostStatus.PUBLISHED,
            accounts=[linkedin, x],
            updated_at=now,
        )
        fakes.posts.publish_target(post, linkedin, published_at=published_at)
    fakes.posts.add_post(
        workspace_id=workspace_id, status=PostStatus.SCHEDULED, accounts=[x], updated_at=now
    )
    fakes.posts.add_post(
        workspace_id=workspace_id, status=PostStatus.DRAFT, accounts=[x, quiet], updated_at=now
    )

    accounts = await list_accounts(caller=caller_of(camille), services=fakes.account_services)

    activity = {item.account.id: item.activity for item in accounts}
    assert activity == {
        linkedin.id: AccountActivity(published=2, scheduled=0),
        x.id: AccountActivity(published=0, scheduled=1),
        quiet.id: AccountActivity(),
    }


@pytest.mark.parametrize(
    ("time_zone", "month_start"),
    [
        ("America/New_York", datetime(2026, 12, 1, 5, 0, tzinfo=UTC)),
        ("Asia/Tokyo", datetime(2026, 11, 30, 15, 0, tzinfo=UTC)),
        ("Mars/Olympus", MONTH_START),
    ],
)
async def test_starts_the_month_in_the_time_zone_of_the_caller(
    fakes: FakePostServices, camille: FakeUser, time_zone: str, month_start: datetime
) -> None:
    camille.time_zone = time_zone
    workspace_id = workspace_of(camille)
    account = fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    now = fakes.auth.clock.now()
    for published_at in (month_start - timedelta(seconds=1), month_start):
        post = fakes.posts.add_post(
            workspace_id=workspace_id,
            status=PostStatus.PUBLISHED,
            accounts=[account],
            updated_at=now,
        )
        fakes.posts.publish_target(post, account, published_at=published_at)

    [listed] = await list_accounts(caller=caller_of(camille), services=fakes.account_services)

    assert listed.activity == AccountActivity(published=1)


async def test_lists_an_account_whose_token_ended_as_expired(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    now = fakes.auth.clock.now()
    ended = fakes.posts.add_account(
        workspace_id=workspace_id, network=Network.TIKTOK, expires_at=now
    )
    ending = fakes.posts.add_account(
        workspace_id=workspace_id, network=Network.X, expires_at=now + timedelta(seconds=1)
    )
    flagged = fakes.posts.add_account(
        workspace_id=workspace_id,
        network=Network.YOUTUBE,
        status=AccountStatus.EXPIRED,
        expires_at=now + timedelta(days=60),
    )

    accounts = await list_accounts(caller=caller_of(camille), services=fakes.account_services)

    assert [(item.account.id, item.account.status) for item in accounts] == [
        (flagged.id, AccountStatus.EXPIRED),
        (ended.id, AccountStatus.EXPIRED),
        (ending.id, AccountStatus.CONNECTED),
    ]
    assert [item.account.expires_at for item in accounts] == [
        now + timedelta(days=60),
        now,
        now + timedelta(seconds=1),
    ]
    assert ended.status is AccountStatus.CONNECTED
