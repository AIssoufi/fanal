"""Tests of the repository of the connections of social accounts on the migrated database: a
state serves once, the expired connections go, and deleting a workspace, a user or an account
deletes its connections."""

import uuid
from collections.abc import AsyncIterator
from dataclasses import replace
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine, delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import AccountConnection, SocialAccount, User, Workspace
from fanal.adapters.database.repositories.account_connections import SqlConnectionRepository
from fanal.application.accounts.ports import PendingConnection
from fanal.domain.social_accounts import Network
from tests.adapters.database.utils import rolled_back_session

pytestmark = [pytest.mark.database, pytest.mark.anyio]

NOW = datetime(2026, 12, 5, 9, 0, tzinfo=UTC)
"""Time of the tests."""

STATE_HASH = "a" * 64
"""Hash of the state of the connection of the tests."""


@pytest.fixture
async def session(migrated_engine: Engine) -> AsyncIterator[AsyncSession]:
    """Async session inside a transaction rolled back after the test."""
    async with rolled_back_session(migrated_engine) as test_session:
        yield test_session


@pytest.fixture
async def connection(session: AsyncSession) -> PendingConnection:
    """Connection of a new account of LinkedIn, by an admin of Maison Lumen, ending in ten
    minutes."""
    workspace = Workspace(name="Maison Lumen")
    user = User(email=f"{uuid.uuid4()}@maisonlumen.fr", name="Camille Roux", password_hash=None)
    session.add_all([workspace, user])
    await session.flush()
    return PendingConnection(
        workspace_id=workspace.id,
        user_id=user.id,
        network=Network.LINKEDIN,
        account_id=None,
        code_verifier_encrypted=b"sealed verifier",
        redirect_uri="https://api.fanal.issoufi.fr/accounts/callback/linkedin",
        expires_at=NOW + timedelta(minutes=10),
    )


async def count_connections(session: AsyncSession) -> int:
    """Return the number of connections in the database."""
    return await session.scalar(select(func.count()).select_from(AccountConnection)) or 0


async def test_gives_back_a_connection_once(
    session: AsyncSession, connection: PendingConnection
) -> None:
    connections = SqlConnectionRepository(session)
    await connections.add(connection=connection, state_hash=STATE_HASH)

    assert await connections.take(STATE_HASH) == connection
    assert await connections.take(STATE_HASH) is None
    assert await count_connections(session) == 0


async def test_finds_nothing_for_another_state(
    session: AsyncSession, connection: PendingConnection
) -> None:
    connections = SqlConnectionRepository(session)
    await connections.add(connection=connection, state_hash=STATE_HASH)

    assert await connections.take("b" * 64) is None
    assert await count_connections(session) == 1


async def test_keeps_the_account_of_a_reconnection(
    session: AsyncSession, connection: PendingConnection
) -> None:
    account = SocialAccount(
        workspace_id=connection.workspace_id,
        network=Network.LINKEDIN,
        display_name="Maison Lumen",
        handle="Page entreprise",
    )
    session.add(account)
    await session.flush()
    reconnection = replace(connection, account_id=account.id)
    connections = SqlConnectionRepository(session)
    await connections.add(connection=reconnection, state_hash=STATE_HASH)

    assert await connections.take(STATE_HASH) == reconnection


async def test_forgets_the_connections_that_ended(
    session: AsyncSession, connection: PendingConnection
) -> None:
    connections = SqlConnectionRepository(session)
    ends = {
        "ended": NOW - timedelta(seconds=1),
        "ends now": NOW,
        "alive": NOW + timedelta(seconds=1),
    }
    for index, expires_at in enumerate(ends.values()):
        await connections.add(
            connection=replace(connection, expires_at=expires_at), state_hash=str(index) * 64
        )

    await connections.delete_expired(NOW)

    hashes = await session.scalars(select(AccountConnection.state_hash))
    assert list(hashes) == ["2" * 64]


@pytest.mark.parametrize("owner", [Workspace, User])
async def test_deleting_the_workspace_or_the_user_deletes_the_connections(
    session: AsyncSession, connection: PendingConnection, owner: type[Workspace] | type[User]
) -> None:
    await SqlConnectionRepository(session).add(connection=connection, state_hash=STATE_HASH)
    owner_id = connection.workspace_id if owner is Workspace else connection.user_id

    await session.execute(delete(owner).where(owner.id == owner_id))

    assert await count_connections(session) == 0
