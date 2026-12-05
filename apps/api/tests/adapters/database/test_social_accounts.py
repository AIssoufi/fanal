"""Tests of the repository of the social accounts on the migrated database: their order, the
accounts that a network grants, and the isolation of the workspaces."""

import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine, select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import Post, PostTarget, SocialAccount, Workspace
from fanal.adapters.database.repositories.social_accounts import SqlSocialAccountRepository
from fanal.application.accounts.ports import AccountActivity, GrantedAccount, StoredSocialAccount
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import AccountSettings, AccountStatus, Network
from tests.adapters.database.utils import rolled_back_session

pytestmark = [pytest.mark.database, pytest.mark.anyio]


@pytest.fixture
async def session(migrated_engine: Engine) -> AsyncIterator[AsyncSession]:
    """Async session inside a transaction rolled back after the test."""
    async with rolled_back_session(migrated_engine) as test_session:
        yield test_session


async def add_workspace(session: AsyncSession, name: str) -> Workspace:
    """Save an empty workspace."""
    workspace = Workspace(name=name)
    session.add(workspace)
    await session.flush()
    return workspace


async def test_lists_the_accounts_in_the_order_of_the_networks_then_by_name(
    session: AsyncSession,
) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    rows = [
        (Network.X, "Maison Lumen", AccountStatus.CONNECTED),
        (Network.YOUTUBE, "Lumen Atelier", AccountStatus.EXPIRED),
        (Network.FACEBOOK, "Maison Lumen", AccountStatus.CONNECTED),
        (Network.FACEBOOK, "Lumen Boutique", AccountStatus.CONNECTED),
        (Network.LINKEDIN, "Maison Lumen", AccountStatus.CONNECTED),
    ]
    session.add_all(
        SocialAccount(
            workspace_id=lumen.id,
            network=network,
            display_name=name,
            handle=f"@{name}",
            status=status,
        )
        for network, name, status in rows
    )
    await session.flush()

    accounts = await SqlSocialAccountRepository(session).list_for_workspace(lumen.id)

    assert [(account.network, account.display_name) for account in accounts] == [
        (Network.FACEBOOK, "Lumen Boutique"),
        (Network.FACEBOOK, "Maison Lumen"),
        (Network.LINKEDIN, "Maison Lumen"),
        (Network.YOUTUBE, "Lumen Atelier"),
        (Network.X, "Maison Lumen"),
    ]
    assert accounts[3] == StoredSocialAccount(
        id=accounts[3].id,
        network=Network.YOUTUBE,
        display_name="Lumen Atelier",
        handle="@Lumen Atelier",
        status=AccountStatus.EXPIRED,
    )


async def test_reads_the_end_of_the_token_of_an_account(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    expires_at = datetime(2026, 12, 8, 8, 0, tzinfo=UTC)
    account = SocialAccount(
        workspace_id=lumen.id,
        network=Network.TIKTOK,
        display_name="lumen.atelier",
        handle="@lumen.atelier",
        status=AccountStatus.CONNECTED,
        expires_at=expires_at,
    )
    session.add(account)
    await session.flush()
    repository = SqlSocialAccountRepository(session)

    [listed] = await repository.list_for_workspace(lumen.id)
    found = await repository.find_account(workspace_id=lumen.id, account_id=account.id)

    assert listed.expires_at == expires_at
    assert found == listed


async def test_keeps_each_workspace_to_itself(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    morel = await add_workspace(session, "Atelier Morel")
    empty = await add_workspace(session, "Sans compte")
    session.add_all(
        SocialAccount(
            workspace_id=workspace.id,
            network=Network.X,
            display_name=workspace.name,
            handle="@marque",
        )
        for workspace in (lumen, morel)
    )
    await session.flush()
    accounts = SqlSocialAccountRepository(session)

    assert [account.display_name for account in await accounts.list_for_workspace(lumen.id)] == [
        "Maison Lumen"
    ]
    assert await accounts.list_for_workspace(empty.id) == []


NOW = datetime(2026, 12, 5, 9, 0, tzinfo=UTC)
"""Time of the grants of the tests."""

GRANT = GrantedAccount(
    display_name="Maison Lumen",
    handle="@maisonlumen",
    access_token="unused",  # noqa: S106 (the repository stores the encrypted token)
    expires_at=NOW + timedelta(days=60),
)
"""Account that the network grants in the tests."""

SETTINGS_SAVED = {
    "slots": ["09:30", "12:00", "18:00"],
    "signature": "Maison Lumen, atelier de luminaires · #maisonlumen",
    "requires_review": True,
}
"""Settings of an account as the database holds them, those of the AccountSettings mockup."""

SETTINGS = AccountSettings(
    slots=("09:30", "12:00", "18:00"),
    signature="Maison Lumen, atelier de luminaires · #maisonlumen",
    requires_review=True,
)
"""The same settings, as the use cases read them."""


async def add_account(
    session: AsyncSession,
    workspace: Workspace,
    *,
    network: Network = Network.X,
    handle: str = "@maisonlumen",
    status: AccountStatus = AccountStatus.EXPIRED,
) -> SocialAccount:
    """Save a social account of a workspace, with an old token."""
    account = SocialAccount(
        workspace_id=workspace.id,
        network=network,
        display_name="Ancien nom",
        handle=handle,
        status=status,
        token_encrypted=b"old",
    )
    session.add(account)
    await session.flush()
    return account


async def row_of(session: AsyncSession, account_id: uuid.UUID) -> SocialAccount:
    """Return the row of an account as the database holds it now."""
    row = await session.scalar(
        select(SocialAccount)
        .where(SocialAccount.id == account_id)
        .execution_options(populate_existing=True)
    )
    assert row is not None
    return row


async def test_finds_an_account_of_the_workspace_only(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    morel = await add_workspace(session, "Atelier Morel")
    account = await add_account(session, lumen)
    accounts = SqlSocialAccountRepository(session)

    found = await accounts.find_account(workspace_id=lumen.id, account_id=account.id)

    assert found == StoredSocialAccount(
        id=account.id,
        network=Network.X,
        display_name="Ancien nom",
        handle="@maisonlumen",
        status=AccountStatus.EXPIRED,
    )
    assert await accounts.find_account(workspace_id=morel.id, account_id=account.id) is None
    assert await accounts.find_account(workspace_id=lumen.id, account_id=uuid.uuid4()) is None


async def test_adds_the_account_that_a_network_granted(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")

    account_id = await SqlSocialAccountRepository(session).save_grant(
        workspace_id=lumen.id,
        network=Network.LINKEDIN,
        account_id=None,
        grant=GRANT,
        token_encrypted=b"sealed",
        now=NOW,
    )

    row = await row_of(session, account_id)
    assert row.workspace_id == lumen.id
    assert (row.network, row.display_name, row.handle) == (
        Network.LINKEDIN,
        "Maison Lumen",
        "@maisonlumen",
    )
    assert row.token_encrypted == b"sealed"
    assert row.expires_at == GRANT.expires_at
    assert row.status is AccountStatus.CONNECTED


@pytest.mark.parametrize("status", [AccountStatus.EXPIRED, AccountStatus.DISCONNECTED])
async def test_renews_the_account_of_the_same_network_and_handle_with_its_name_in_fanal(
    session: AsyncSession, status: AccountStatus
) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    morel = await add_workspace(session, "Atelier Morel")
    known = await add_account(session, lumen, status=status)
    known.settings = SETTINGS_SAVED
    await session.flush()
    other = await add_account(session, morel)
    accounts = SqlSocialAccountRepository(session)

    account_id = await accounts.save_grant(
        workspace_id=lumen.id,
        network=Network.X,
        account_id=None,
        grant=GRANT,
        token_encrypted=b"sealed",
        now=NOW,
    )

    assert account_id == known.id
    row = await row_of(session, known.id)
    assert (row.display_name, row.token_encrypted, row.status) == (
        "Ancien nom",
        b"sealed",
        AccountStatus.CONNECTED,
    )
    assert row.settings == SETTINGS_SAVED
    assert row.updated_at == NOW
    assert (await row_of(session, other.id)).token_encrypted == b"old"
    assert len(await accounts.list_for_workspace(lumen.id)) == 1


async def test_a_new_handle_or_network_adds_an_account(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    known = await add_account(session, lumen, handle="@autre")
    accounts = SqlSocialAccountRepository(session)

    first = await accounts.save_grant(
        workspace_id=lumen.id,
        network=Network.X,
        account_id=None,
        grant=GRANT,
        token_encrypted=b"sealed",
        now=NOW,
    )
    second = await accounts.save_grant(
        workspace_id=lumen.id,
        network=Network.FACEBOOK,
        account_id=None,
        grant=GRANT,
        token_encrypted=b"sealed",
        now=NOW,
    )

    assert len({known.id, first, second}) == 3


async def test_renews_the_account_of_the_reconnection_whatever_the_grant(
    session: AsyncSession,
) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    account = await add_account(session, lumen, network=Network.TIKTOK, handle="@lumen.atelier")

    account_id = await SqlSocialAccountRepository(session).save_grant(
        workspace_id=lumen.id,
        network=Network.TIKTOK,
        account_id=account.id,
        grant=GRANT,
        token_encrypted=b"sealed",
        now=NOW,
    )

    assert account_id == account.id
    row = await row_of(session, account.id)
    assert (row.display_name, row.handle) == ("Ancien nom", "@lumen.atelier")
    assert (row.token_encrypted, row.expires_at, row.status) == (
        b"sealed",
        GRANT.expires_at,
        AccountStatus.CONNECTED,
    )


async def test_a_reconnection_does_not_reach_another_workspace(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    morel = await add_workspace(session, "Atelier Morel")
    other = await add_account(session, morel, handle="@morel")

    account_id = await SqlSocialAccountRepository(session).save_grant(
        workspace_id=lumen.id,
        network=Network.X,
        account_id=other.id,
        grant=GRANT,
        token_encrypted=b"sealed",
        now=NOW,
    )

    assert account_id != other.id
    assert (await row_of(session, account_id)).workspace_id == lumen.id
    assert (await row_of(session, other.id)).token_encrypted == b"old"


async def test_keeps_a_grant_without_an_end(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    await add_account(session, lumen)
    lasting = GrantedAccount(
        display_name=GRANT.display_name,
        handle=GRANT.handle,
        access_token=GRANT.access_token,
        expires_at=None,
    )

    account_id = await SqlSocialAccountRepository(session).save_grant(
        workspace_id=lumen.id,
        network=Network.X,
        account_id=None,
        grant=lasting,
        token_encrypted=b"sealed",
        now=NOW,
    )

    assert (await row_of(session, account_id)).expires_at is None


async def add_target(
    session: AsyncSession,
    account: SocialAccount,
    *,
    status: PostStatus,
    target: TargetStatus = TargetStatus.PENDING,
    published_at: datetime | None = None,
) -> None:
    """Save a post of the workspace of an account, with a target on it."""
    post = Post(workspace_id=account.workspace_id, status=status)
    session.add(post)
    await session.flush()
    session.add(
        PostTarget(
            workspace_id=account.workspace_id,
            post_id=post.id,
            social_account_id=account.id,
            status=target,
            published_at=published_at,
        )
    )
    await session.flush()


async def add_published(session: AsyncSession, account: SocialAccount, *, at: datetime) -> None:
    """Save a post published on an account at a time."""
    await add_target(
        session,
        account,
        status=PostStatus.PUBLISHED,
        target=TargetStatus.PUBLISHED,
        published_at=at,
    )


async def test_counts_the_posts_published_since_a_time_and_the_scheduled_ones(
    session: AsyncSession,
) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    morel = await add_workspace(session, "Atelier Morel")
    linkedin = await add_account(session, lumen, network=Network.LINKEDIN)
    x = await add_account(session, lumen)
    quiet = await add_account(session, lumen, network=Network.YOUTUBE)
    other = await add_account(session, morel)
    await add_published(session, linkedin, at=NOW)
    await add_published(session, linkedin, at=NOW + timedelta(days=1))
    await add_published(session, linkedin, at=NOW - timedelta(seconds=1))
    # Only a target that went out counts, whatever its date.
    await add_target(
        session, linkedin, status=PostStatus.FAILED, target=TargetStatus.FAILED, published_at=NOW
    )
    await add_target(session, x, status=PostStatus.SCHEDULED)
    await add_target(session, x, status=PostStatus.SCHEDULED)
    await add_target(
        session, x, status=PostStatus.SCHEDULED, target=TargetStatus.PUBLISHED, published_at=NOW
    )
    await add_target(session, quiet, status=PostStatus.DRAFT)
    await add_target(session, quiet, status=PostStatus.PENDING_REVIEW)
    await add_target(session, other, status=PostStatus.SCHEDULED)
    accounts = SqlSocialAccountRepository(session)

    activity = await accounts.count_activity(workspace_id=lumen.id, published_since=NOW)

    assert activity == {
        linkedin.id: AccountActivity(published=2, scheduled=0),
        x.id: AccountActivity(published=1, scheduled=2),
    }
    assert await accounts.count_activity(workspace_id=morel.id, published_since=NOW) == {
        other.id: AccountActivity(scheduled=1)
    }


async def test_reads_the_settings_of_an_account_and_defaults_without_them(
    session: AsyncSession,
) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    with_settings = await add_account(session, lumen, network=Network.FACEBOOK)
    with_settings.settings = SETTINGS_SAVED
    without = await add_account(session, lumen, network=Network.X)
    await session.flush()
    repository = SqlSocialAccountRepository(session)

    found = await repository.find_account(workspace_id=lumen.id, account_id=with_settings.id)
    listed = await repository.list_for_workspace(lumen.id)

    assert found is not None
    assert found.settings == SETTINGS
    assert [account.settings for account in listed] == [SETTINGS, AccountSettings()]
    assert listed[1].id == without.id


async def test_saves_the_name_in_fanal_and_the_settings(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    account = await add_account(session, lumen)
    repository = SqlSocialAccountRepository(session)

    await repository.save_settings(
        workspace_id=lumen.id,
        account_id=account.id,
        display_name="Lumen sur X",
        settings=SETTINGS,
        now=NOW,
    )

    row = await row_of(session, account.id)
    assert (row.display_name, row.handle, row.settings) == (
        "Lumen sur X",
        "@maisonlumen",
        SETTINGS_SAVED,
    )
    assert row.updated_at == NOW


async def test_saves_no_settings_in_another_workspace(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    morel = await add_workspace(session, "Atelier Morel")
    account = await add_account(session, morel)
    repository = SqlSocialAccountRepository(session)

    await repository.save_settings(
        workspace_id=lumen.id,
        account_id=account.id,
        display_name="Pris",
        settings=SETTINGS,
        now=NOW,
    )
    await repository.disconnect(workspace_id=lumen.id, account_id=account.id, now=NOW)

    row = await row_of(session, account.id)
    assert (row.display_name, row.settings, row.status) == (
        "Ancien nom",
        {},
        AccountStatus.EXPIRED,
    )
    assert row.token_encrypted == b"old"


async def test_disconnects_an_account_which_leaves_the_list(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    account = await add_account(session, lumen, status=AccountStatus.CONNECTED)
    account.expires_at = NOW + timedelta(days=30)
    kept = await add_account(session, lumen, network=Network.FACEBOOK)
    await session.flush()
    repository = SqlSocialAccountRepository(session)

    await repository.disconnect(workspace_id=lumen.id, account_id=account.id, now=NOW)

    row = await row_of(session, account.id)
    assert (row.status, row.token_encrypted, row.expires_at, row.updated_at) == (
        AccountStatus.DISCONNECTED,
        None,
        None,
        NOW,
    )
    assert row.display_name == "Ancien nom"
    assert [listed.id for listed in await repository.list_for_workspace(lumen.id)] == [kept.id]
    assert await repository.find_account(workspace_id=lumen.id, account_id=account.id) is None


async def test_a_reconnection_brings_back_a_disconnected_account(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    account = await add_account(session, lumen, status=AccountStatus.DISCONNECTED)
    repository = SqlSocialAccountRepository(session)

    account_id = await repository.save_grant(
        workspace_id=lumen.id,
        network=Network.X,
        account_id=account.id,
        grant=GRANT,
        token_encrypted=b"sealed",
        now=NOW,
    )

    assert account_id == account.id
    found = await repository.find_account(workspace_id=lumen.id, account_id=account.id)
    assert found is not None
    assert found.status is AccountStatus.CONNECTED
