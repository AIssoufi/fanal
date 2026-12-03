"""Tests of the sign-out use case, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import InvalidSessionError
from fanal.application.auth.login import LoginCommand, log_in
from fanal.application.auth.logout import log_out
from fanal.application.auth.ports import SessionGrant
from fanal.application.auth.refresh_session import refresh_session
from tests.application.auth.fakes import PASSWORD, START, FakeServices

pytestmark = pytest.mark.anyio


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, with the account of Camille Roux."""
    fakes = FakeServices()
    fakes.accounts.add_user()
    return fakes


async def sign_in(fakes: FakeServices) -> SessionGrant:
    """Open a session of Camille Roux."""
    command = LoginCommand(
        email="camille@maisonlumen.fr", password=PASSWORD, persistent=True, client_ip=None
    )
    return await log_in(command=command, services=fakes.services)


async def test_closes_the_session_of_the_token(fakes: FakeServices) -> None:
    grant = await sign_in(fakes)
    await sign_in(fakes)
    fakes.clock.advance(timedelta(minutes=3))

    await log_out(refresh_token=grant.refresh_token, services=fakes.services)

    closed, still_open = fakes.sessions.sessions
    assert closed.revoked_at == START + timedelta(minutes=3)
    assert closed.replaced_at is None
    assert still_open.revoked_at is None


async def test_refuses_to_renew_a_closed_session_and_leaves_the_others_open(
    fakes: FakeServices,
) -> None:
    grant = await sign_in(fakes)
    other = await sign_in(fakes)
    await log_out(refresh_token=grant.refresh_token, services=fakes.services)

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=grant.refresh_token, services=fakes.services)

    renewed = await refresh_session(refresh_token=other.refresh_token, services=fakes.services)
    assert renewed.identity.email == "camille@maisonlumen.fr"


@pytest.mark.parametrize("token", [None, "", "unknown-token"])
async def test_does_nothing_without_a_valid_token(fakes: FakeServices, token: str | None) -> None:
    await sign_in(fakes)
    commits = fakes.unit_of_work.commits

    await log_out(refresh_token=token, services=fakes.services)

    assert fakes.unit_of_work.commits == commits
    assert len(fakes.sessions.valid()) == 1


async def test_keeps_the_time_of_a_session_already_closed(fakes: FakeServices) -> None:
    grant = await sign_in(fakes)
    await log_out(refresh_token=grant.refresh_token, services=fakes.services)
    fakes.clock.advance(timedelta(hours=1))

    await log_out(refresh_token=grant.refresh_token, services=fakes.services)

    assert fakes.sessions.sessions[0].revoked_at == START
