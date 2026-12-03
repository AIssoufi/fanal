"""Tests of the repositories of the authentication on the migrated database, for what the HTTP
tests cannot reach: two sign-ups racing for one address, several workspaces, locks."""

import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine, select
from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine

from fanal.adapters.database.models import Membership, User, Workspace
from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.attempts import SqlAttemptLog
from fanal.adapters.database.repositories.sessions import SqlSessionRepository
from fanal.application.auth.errors import EmailTakenError
from fanal.domain.attempts import AttemptKind
from fanal.domain.workspaces import Role

pytestmark = [pytest.mark.database, pytest.mark.anyio]

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the tests."""

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

STORED_HASH = "$argon2id$stored"
"""Hash of the accounts of the tests; the repositories store it as given."""

STRONGER_HASH = "$argon2id$stronger"
"""Hash that replaces it."""


@pytest.fixture
async def session(migrated_engine: Engine) -> AsyncIterator[AsyncSession]:
    """Async session inside a transaction rolled back after the test."""
    engine = create_async_engine(migrated_engine.url.render_as_string(hide_password=False))
    async with engine.connect() as connection:
        transaction = await connection.begin()
        async with AsyncSession(
            bind=connection, join_transaction_mode="create_savepoint"
        ) as test_session:
            yield test_session
        await transaction.rollback()
    await engine.dispose()


async def add_user(session: AsyncSession, *, email: str = EMAIL) -> User:
    """Save a user without workspace."""
    user = User(email=email, name="Camille Roux", password_hash=STORED_HASH)
    session.add(user)
    await session.flush()
    return user


async def join(session: AsyncSession, *, user: User, name: str, role: Role, at: datetime) -> None:
    """Make the user a member of a new workspace, from the time `at`."""
    workspace = Workspace(name=name)
    session.add(workspace)
    await session.flush()
    session.add(Membership(workspace_id=workspace.id, user_id=user.id, role=role, created_at=at))
    await session.flush()


async def test_creates_the_owner_and_finds_their_identity(session: AsyncSession) -> None:
    accounts = SqlAccountRepository(session)

    identity = await accounts.create_owner(
        name="Camille Roux", email=EMAIL, password_hash=STORED_HASH, workspace_name="Maison Lumen"
    )

    assert await accounts.find_identity(identity.user_id) == identity
    assert identity.role is Role.ADMIN
    found = await accounts.find_user_by_email(EMAIL)
    assert found is not None
    assert (found.id, found.password_hash) == (identity.user_id, STORED_HASH)


async def test_reports_an_address_taken_meanwhile_and_goes_on(session: AsyncSession) -> None:
    await add_user(session)
    accounts = SqlAccountRepository(session)

    with pytest.raises(EmailTakenError):
        await accounts.create_owner(
            name="Other", email=EMAIL, password_hash=STORED_HASH, workspace_name="Other brand"
        )

    other = await accounts.create_owner(
        name="Hugo Martin",
        email="hugo@maisonlumen.fr",
        password_hash=STORED_HASH,
        workspace_name="Atelier",
    )
    names = set(await session.scalars(select(Workspace.name)))
    assert names == {"Atelier"}
    assert other.workspace_name == "Atelier"


async def test_opens_on_the_first_workspace_joined(session: AsyncSession) -> None:
    user = await add_user(session)
    await join(session, user=user, name="Atelier", role=Role.VIEWER, at=NOW)
    await join(session, user=user, name="Maison Lumen", role=Role.EDITOR, at=NOW - timedelta(1))

    identity = await SqlAccountRepository(session).find_identity(user.id)

    assert identity is not None
    assert (identity.workspace_name, identity.role) == ("Maison Lumen", Role.EDITOR)


async def test_finds_no_identity_without_workspace_or_user(session: AsyncSession) -> None:
    user = await add_user(session)
    accounts = SqlAccountRepository(session)

    assert await accounts.find_identity(user.id) is None
    assert await accounts.find_identity(uuid.uuid4()) is None
    assert await accounts.find_user_by_email("nobody@maisonlumen.fr") is None


async def test_updates_a_password_hash(session: AsyncSession) -> None:
    user = await add_user(session)
    accounts = SqlAccountRepository(session)

    await accounts.update_password_hash(user_id=user.id, password_hash=STRONGER_HASH)

    found = await accounts.find_user_by_email(EMAIL)
    assert found is not None
    assert found.password_hash == STRONGER_HASH


async def test_replaces_revokes_and_finds_sessions(session: AsyncSession) -> None:
    user = await add_user(session)
    other = await add_user(session, email="hugo@maisonlumen.fr")
    sessions = SqlSessionRepository(session)
    for token_hash, owner in (("a" * 64, user), ("b" * 64, user), ("c" * 64, other)):
        await sessions.add(user_id=owner.id, token_hash=token_hash, expires_at=NOW, persistent=True)

    first = await sessions.find_for_update("a" * 64)
    assert first is not None
    await sessions.replace(session_id=first.id, now=NOW)
    await sessions.replace(session_id=first.id, now=NOW + timedelta(1))
    await sessions.revoke_all(user_id=user.id, now=NOW + timedelta(2))

    replaced = await sessions.find_for_update("a" * 64)
    revoked = await sessions.find_for_update("b" * 64)
    untouched = await sessions.find_for_update("c" * 64)
    assert replaced is not None
    assert (replaced.revoked_at, replaced.replaced_at) == (NOW, NOW)
    assert revoked is not None
    assert (revoked.revoked_at, revoked.replaced_at) == (NOW + timedelta(2), None)
    assert untouched is not None
    assert untouched.revoked_at is None
    assert untouched.persistent is True
    assert await sessions.find_for_update("d" * 64) is None


async def test_counts_clears_and_forgets_attempts(session: AsyncSession) -> None:
    attempts = SqlAttemptLog(session)
    kind = AttemptKind.LOGIN_FAILURE_BY_EMAIL
    for minutes in (0, 5, 10):
        await attempts.record(kind=kind, key_hash="k" * 64, now=NOW + timedelta(minutes=minutes))
    await attempts.record(kind=AttemptKind.LOGIN_FAILURE_BY_IP, key_hash="k" * 64, now=NOW)

    summary = await attempts.summarize(kind=kind, key_hash="k" * 64, since=NOW)
    assert (summary.count, summary.oldest) == (2, NOW + timedelta(minutes=5))
    empty = await attempts.summarize(kind=kind, key_hash="z" * 64, since=NOW)
    assert (empty.count, empty.oldest) == (0, None)

    await attempts.forget_before(NOW + timedelta(minutes=5))
    summary = await attempts.summarize(kind=kind, key_hash="k" * 64, since=NOW - timedelta(1))
    assert summary.count == 2

    await attempts.clear(kind=kind, key_hash="k" * 64)
    assert (await attempts.summarize(kind=kind, key_hash="k" * 64, since=NOW)).count == 0
    by_ip = AttemptKind.LOGIN_FAILURE_BY_IP
    assert (
        await attempts.summarize(kind=by_ip, key_hash="k" * 64, since=NOW - timedelta(1))
    ).count == 0
