"""Tests of the renewal of a session, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import InvalidSessionError
from fanal.application.auth.login import LoginCommand, log_in
from fanal.application.auth.ports import SessionGrant
from fanal.application.auth.refresh_session import refresh_session
from fanal.application.auth.sessions import hash_refresh_token
from tests.application.auth.fakes import PASSWORD, START, FakeServices, FakeUser

pytestmark = pytest.mark.anyio

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, with the account of Camille Roux."""
    fakes = FakeServices()
    fakes.accounts.add_user(email=EMAIL)
    return fakes


@pytest.fixture
def user(fakes: FakeServices) -> FakeUser:
    """Account of Camille Roux."""
    return fakes.accounts.users[EMAIL]


async def sign_in(fakes: FakeServices, *, persistent: bool = False) -> SessionGrant:
    """Open a session of Camille Roux."""
    command = LoginCommand(email=EMAIL, password=PASSWORD, persistent=persistent, client_ip=None)
    return await log_in(command=command, services=fakes.services)


async def test_replaces_the_refresh_token(fakes: FakeServices) -> None:
    first = await sign_in(fakes)
    fakes.clock.advance(timedelta(minutes=20))

    renewed = await refresh_session(refresh_token=first.refresh_token, services=fakes.services)

    old, new = fakes.sessions.sessions
    assert renewed.refresh_token != first.refresh_token
    assert old.revoked_at == old.replaced_at == START + timedelta(minutes=20)
    assert new.token_hash == hash_refresh_token(renewed.refresh_token)
    assert new.revoked_at is None
    assert renewed.identity == first.identity
    assert renewed.access_token != first.access_token


async def test_keeps_the_session_and_its_start(fakes: FakeServices) -> None:
    first = await sign_in(fakes)
    fakes.clock.advance(timedelta(hours=2))
    second = await refresh_session(refresh_token=first.refresh_token, services=fakes.services)
    fakes.clock.advance(timedelta(hours=2))

    await refresh_session(refresh_token=second.refresh_token, services=fakes.services)

    [session_id] = {session.session_id for session in fakes.sessions.sessions}
    assert {session.session_started_at for session in fakes.sessions.sessions} == {START}
    assert f":{session_id}:" in second.access_token


async def test_starts_a_new_session_at_each_sign_in(fakes: FakeServices) -> None:
    await sign_in(fakes)
    fakes.clock.advance(timedelta(hours=1))
    await sign_in(fakes)

    first, second = fakes.sessions.sessions
    assert first.session_id != second.session_id
    assert (first.session_started_at, second.session_started_at) == (
        START,
        START + timedelta(hours=1),
    )


@pytest.mark.parametrize(
    ("persistent", "lifetime"), [(True, timedelta(days=30)), (False, timedelta(hours=12))]
)
async def test_pushes_the_expiry_back_and_keeps_the_choice_to_stay(
    fakes: FakeServices, persistent: bool, lifetime: timedelta
) -> None:
    first = await sign_in(fakes, persistent=persistent)
    fakes.clock.advance(timedelta(hours=2))

    renewed = await refresh_session(refresh_token=first.refresh_token, services=fakes.services)

    assert renewed.persistent is persistent
    assert fakes.sessions.sessions[-1].persistent is persistent
    assert renewed.refresh_token_expires_at == START + timedelta(hours=2) + lifetime


async def test_renews_a_renewed_session_again(fakes: FakeServices) -> None:
    grant = await sign_in(fakes)
    for _ in range(3):
        grant = await refresh_session(refresh_token=grant.refresh_token, services=fakes.services)

    assert len(fakes.sessions.valid()) == 1
    assert fakes.sessions.valid()[0].token_hash == hash_refresh_token(grant.refresh_token)


@pytest.mark.parametrize("token", [None, "", "unknown-token"])
async def test_refuses_a_missing_or_unknown_token(fakes: FakeServices, token: str | None) -> None:
    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=token, services=fakes.services)

    assert fakes.unit_of_work.commits == 0


@pytest.mark.parametrize(
    ("persistent", "lifetime"), [(True, timedelta(days=30)), (False, timedelta(hours=12))]
)
async def test_refuses_an_expired_session(
    fakes: FakeServices, persistent: bool, lifetime: timedelta
) -> None:
    grant = await sign_in(fakes, persistent=persistent)
    fakes.clock.advance(lifetime)

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=grant.refresh_token, services=fakes.services)

    assert len(fakes.sessions.sessions) == 1


async def test_renews_a_session_just_before_it_expires(fakes: FakeServices) -> None:
    grant = await sign_in(fakes)
    fakes.clock.advance(timedelta(hours=12) - timedelta(seconds=1))

    renewed = await refresh_session(refresh_token=grant.refresh_token, services=fakes.services)

    assert renewed.identity.email == EMAIL


async def test_closes_every_session_when_a_replaced_token_comes_back(
    fakes: FakeServices, user: FakeUser
) -> None:
    stolen = await sign_in(fakes)
    other_device = await sign_in(fakes, persistent=True)
    renewed = await refresh_session(refresh_token=stolen.refresh_token, services=fakes.services)
    fakes.clock.advance(timedelta(minutes=1))

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=stolen.refresh_token, services=fakes.services)

    assert fakes.sessions.valid() == []
    for token in (renewed.refresh_token, other_device.refresh_token):
        with pytest.raises(InvalidSessionError):
            await refresh_session(refresh_token=token, services=fakes.services)


async def test_leaves_the_sessions_of_other_users_open(fakes: FakeServices) -> None:
    other = fakes.accounts.add_user(email="hugo@maisonlumen.fr")
    stolen = await sign_in(fakes)
    await refresh_session(refresh_token=stolen.refresh_token, services=fakes.services)
    command = LoginCommand(email=other.email, password=PASSWORD, persistent=False, client_ip=None)
    await log_in(command=command, services=fakes.services)

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=stolen.refresh_token, services=fakes.services)

    assert [session.user_id for session in fakes.sessions.valid()] == [other.id]


async def test_closes_the_session_of_a_user_without_workspace(
    fakes: FakeServices, user: FakeUser
) -> None:
    grant = await sign_in(fakes)
    user.workspaces.clear()

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=grant.refresh_token, services=fakes.services)

    assert fakes.sessions.valid() == []
