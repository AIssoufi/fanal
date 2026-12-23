"""Tests of the repositories of the authentication on the migrated database, for what the HTTP
tests cannot reach: two sign-ups racing for one address, several workspaces, sessions and links
of several users."""

import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine, select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import Membership, User, Workspace
from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.attempts import SqlAttemptLog
from fanal.adapters.database.repositories.deletion_proofs import SqlDeletionProofRepository
from fanal.adapters.database.repositories.password_resets import SqlPasswordResetRepository
from fanal.adapters.database.repositories.sessions import SqlSessionRepository
from fanal.application.auth.errors import EmailTakenError
from fanal.application.auth.ports import ProfileChanges, StoredPasswordReset, StoredProfile
from fanal.domain.attempts import AttemptKind
from fanal.domain.workspaces import Role
from tests.adapters.database.utils import rolled_back_session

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
    async with rolled_back_session(migrated_engine) as test_session:
        yield test_session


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
        await sessions.add(
            user_id=owner.id,
            token_hash=token_hash,
            expires_at=NOW,
            persistent=True,
            session_id=uuid.uuid4(),
            session_started_at=NOW,
        )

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


async def add_session(
    sessions: SqlSessionRepository,
    *,
    user: User,
    token_hash: str,
    session_id: uuid.UUID,
    started_at: datetime = NOW,
) -> None:
    """Store a refresh token of a session of the user."""
    await sessions.add(
        user_id=user.id,
        token_hash=token_hash,
        expires_at=NOW + timedelta(days=1),
        persistent=False,
        session_id=session_id,
        session_started_at=started_at,
    )


async def test_keeps_one_session_when_closing_the_others(session: AsyncSession) -> None:
    user = await add_user(session)
    other = await add_user(session, email="hugo@maisonlumen.fr")
    sessions = SqlSessionRepository(session)
    kept, closed = uuid.uuid4(), uuid.uuid4()
    await add_session(sessions, user=user, token_hash="a" * 64, session_id=kept)
    await add_session(sessions, user=user, token_hash="b" * 64, session_id=closed)
    await add_session(sessions, user=other, token_hash="c" * 64, session_id=uuid.uuid4())

    await sessions.revoke_all(user_id=user.id, now=NOW, except_session_id=kept)

    states = {}
    for token_hash in ("a" * 64, "b" * 64, "c" * 64):
        found = await sessions.find_for_update(token_hash)
        assert found is not None
        states[token_hash[0]] = found.revoked_at
    assert states == {"a": None, "b": NOW, "c": None}


async def test_closes_every_token_of_one_session_only(session: AsyncSession) -> None:
    user = await add_user(session)
    sessions = SqlSessionRepository(session)
    closed, kept = uuid.uuid4(), uuid.uuid4()
    await add_session(sessions, user=user, token_hash="a" * 64, session_id=closed)
    await add_session(sessions, user=user, token_hash="b" * 64, session_id=closed)
    await add_session(sessions, user=user, token_hash="c" * 64, session_id=kept)
    first = await sessions.find_for_update("a" * 64)
    assert first is not None
    await sessions.revoke(session_id=first.id, now=NOW - timedelta(hours=1))

    await sessions.revoke_session(session_id=closed, now=NOW)

    states = {}
    for token_hash in ("a" * 64, "b" * 64, "c" * 64):
        found = await sessions.find_for_update(token_hash)
        assert found is not None
        states[token_hash[0]] = found.revoked_at
    assert states == {"a": NOW - timedelta(hours=1), "b": NOW, "c": None}


async def test_finds_when_a_renewed_session_started(session: AsyncSession) -> None:
    user = await add_user(session)
    sessions = SqlSessionRepository(session)
    session_id = uuid.uuid4()
    started_at = NOW - timedelta(days=2)
    for token_hash in ("a" * 64, "b" * 64):
        await add_session(
            sessions, user=user, token_hash=token_hash, session_id=session_id, started_at=started_at
        )

    found = await sessions.find_for_update("b" * 64)

    assert found is not None
    assert (found.session_id, found.session_started_at) == (session_id, started_at)
    assert await sessions.find_started_at(session_id) == started_at
    assert await sessions.find_started_at(uuid.uuid4()) is None


async def test_finds_a_user_by_id_and_changes_their_password(session: AsyncSession) -> None:
    user = await add_user(session)
    accounts = SqlAccountRepository(session)

    await accounts.change_password(user_id=user.id, password_hash=STRONGER_HASH, now=NOW)

    found = await accounts.find_user_by_id(user.id)
    assert found is not None
    assert (found.email, found.name, found.password_hash) == (EMAIL, "Camille Roux", STRONGER_HASH)
    profile = await accounts.find_profile(user.id)
    assert profile is not None
    assert profile.password_changed_at == NOW
    assert await accounts.find_user_by_id(uuid.uuid4()) is None
    assert await accounts.find_profile(uuid.uuid4()) is None


async def test_reads_and_updates_a_profile(session: AsyncSession) -> None:
    user = await add_user(session)
    accounts = SqlAccountRepository(session)

    await accounts.update_profile(
        user_id=user.id,
        changes=ProfileChanges(name="Camille Roux-Martin", time_zone="Indian/Comoro"),
    )
    await accounts.update_profile(user_id=user.id, changes=ProfileChanges())

    profile = await accounts.find_profile(user.id)
    assert profile == StoredProfile(
        user_id=user.id,
        email=EMAIL,
        name="Camille Roux-Martin",
        time_zone="Indian/Comoro",
        password_changed_at=user.password_changed_at,
        has_password=True,
    )


async def test_tells_that_a_profile_created_with_google_has_no_password(
    session: AsyncSession,
) -> None:
    accounts = SqlAccountRepository(session)
    identity = await accounts.create_owner(
        name="Jade Morel", email=EMAIL, password_hash=None, workspace_name="Atelier Morel"
    )

    profile = await accounts.find_profile(identity.user_id)
    assert profile is not None
    assert profile.has_password is False

    await accounts.change_password(user_id=identity.user_id, password_hash=STORED_HASH, now=NOW)
    profile = await accounts.find_profile(identity.user_id)
    assert profile is not None
    assert (profile.has_password, profile.password_changed_at) == (True, NOW)


async def test_refuses_an_address_of_another_profile_and_goes_on(session: AsyncSession) -> None:
    user = await add_user(session)
    await add_user(session, email="hugo@maisonlumen.fr")
    accounts = SqlAccountRepository(session)

    with pytest.raises(EmailTakenError):
        await accounts.update_profile(
            user_id=user.id, changes=ProfileChanges(email="hugo@maisonlumen.fr")
        )
    await accounts.update_profile(user_id=user.id, changes=ProfileChanges(email="camille@lumen.fr"))

    profile = await accounts.find_profile(user.id)
    assert profile is not None
    assert profile.email == "camille@lumen.fr"


async def test_replaces_finds_and_deletes_password_reset_links(session: AsyncSession) -> None:
    user = await add_user(session)
    other = await add_user(session, email="hugo@maisonlumen.fr")
    links = SqlPasswordResetRepository(session)
    expires_at = NOW + timedelta(hours=1)
    await links.replace(user_id=user.id, token_hash="a" * 64, expires_at=expires_at)
    await links.replace(user_id=user.id, token_hash="b" * 64, expires_at=expires_at)
    await links.replace(user_id=other.id, token_hash="c" * 64, expires_at=expires_at)

    assert await links.find("a" * 64) is None
    assert await links.find("b" * 64) == StoredPasswordReset(
        user_id=user.id, email=EMAIL, expires_at=expires_at
    )
    locked = await links.find_for_update("c" * 64)
    assert locked is not None
    assert locked.email == "hugo@maisonlumen.fr"

    await links.delete_for_user(user.id)

    assert await links.find("b" * 64) is None
    assert await links.find("c" * 64) is not None


async def test_takes_the_proof_of_a_deletion_once(session: AsyncSession) -> None:
    user = await add_user(session)
    proofs = SqlDeletionProofRepository(session)
    expires_at = NOW + timedelta(minutes=5)
    await proofs.replace(user_id=user.id, token_hash="a" * 64, expires_at=expires_at)

    assert await proofs.take(user_id=user.id, token_hash="a" * 64) == expires_at
    assert await proofs.take(user_id=user.id, token_hash="a" * 64) is None


async def test_keeps_the_last_proof_of_a_deletion_alone(session: AsyncSession) -> None:
    user = await add_user(session)
    proofs = SqlDeletionProofRepository(session)
    expires_at = NOW + timedelta(minutes=5)
    await proofs.replace(user_id=user.id, token_hash="a" * 64, expires_at=expires_at)
    await proofs.replace(user_id=user.id, token_hash="b" * 64, expires_at=expires_at)

    assert await proofs.take(user_id=user.id, token_hash="a" * 64) is None
    assert await proofs.take(user_id=user.id, token_hash="b" * 64) == expires_at


async def test_never_takes_the_proof_of_another_user(session: AsyncSession) -> None:
    user = await add_user(session)
    other = await add_user(session, email="hugo@maisonlumen.fr")
    proofs = SqlDeletionProofRepository(session)
    expires_at = NOW + timedelta(minutes=5)
    await proofs.replace(user_id=user.id, token_hash="a" * 64, expires_at=expires_at)

    assert await proofs.take(user_id=other.id, token_hash="a" * 64) is None
    assert await proofs.take(user_id=user.id, token_hash="a" * 64) == expires_at
