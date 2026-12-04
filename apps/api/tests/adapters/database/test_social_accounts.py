"""Tests of the repository of the social accounts on the migrated database: their order and
the isolation of the workspaces."""

from collections.abc import AsyncIterator

import pytest
from sqlalchemy import Engine
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import SocialAccount, Workspace
from fanal.adapters.database.repositories.social_accounts import SqlSocialAccountRepository
from fanal.application.accounts.ports import StoredSocialAccount
from fanal.domain.social_accounts import AccountStatus, Network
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
