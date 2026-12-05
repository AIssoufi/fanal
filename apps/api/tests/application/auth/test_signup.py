"""Tests of the sign-up use case, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.errors import EmailTakenError, TooManyAttemptsError
from fanal.application.auth.sessions import hash_refresh_token
from fanal.application.auth.signup import SignUpCommand, sign_up
from fanal.domain.attempts import AttemptKind, attempt_limits
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import HASH_PREFIX, PASSWORD, START, FakeServices

pytestmark = pytest.mark.anyio

IP = "203.0.113.7"
"""IP address of the visitor of the tests (documentation range)."""


def command(*, email: str = "camille@maisonlumen.fr", ip: str | None = IP) -> SignUpCommand:
    """Return the sign-up of Camille Roux for Maison Lumen."""
    return SignUpCommand(
        name="Camille Roux",
        email=email,
        password=PASSWORD,
        workspace_name="Maison Lumen",
        client_ip=ip,
    )


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, without any account."""
    return FakeServices()


async def test_creates_the_admin_of_a_new_workspace(fakes: FakeServices) -> None:
    grant = await sign_up(command=command(), services=fakes.services)

    user = fakes.accounts.users["camille@maisonlumen.fr"]
    assert user.password_hash == HASH_PREFIX + "Lanterne2026"
    assert grant.identity.user_id == user.id
    assert grant.identity.name == "Camille Roux"
    assert grant.identity.workspace_name == "Maison Lumen"
    assert grant.identity.role is Role.ADMIN


async def test_opens_a_session_that_ends_with_the_browser(fakes: FakeServices) -> None:
    grant = await sign_up(command=command(), services=fakes.services)

    [session] = fakes.sessions.sessions
    assert session.token_hash == hash_refresh_token(grant.refresh_token)
    assert not grant.persistent
    assert not session.persistent
    assert session.expires_at == grant.refresh_token_expires_at == START + timedelta(hours=12)
    assert session.session_started_at == START
    user_id, session_id = grant.identity.user_id, session.session_id
    assert grant.access_token == f"access:{user_id}:{session_id}:{int(START.timestamp())}"
    assert grant.access_token_lifetime == timedelta(minutes=15)
    assert fakes.unit_of_work.commits == 1


async def test_stores_the_address_in_lowercase(fakes: FakeServices) -> None:
    grant = await sign_up(
        command=command(email="  Camille@MaisonLumen.FR "), services=fakes.services
    )

    assert grant.identity.email == "camille@maisonlumen.fr"
    assert list(fakes.accounts.users) == ["camille@maisonlumen.fr"]


async def test_refuses_an_address_already_used_in_any_case(fakes: FakeServices) -> None:
    fakes.accounts.add_user()

    with pytest.raises(EmailTakenError):
        await sign_up(command=command(email="CAMILLE@maisonlumen.fr"), services=fakes.services)

    assert fakes.sessions.sessions == []
    assert fakes.attempts.count(AttemptKind.SIGNUP_BY_IP) == 1
    assert fakes.unit_of_work.commits == 1


async def test_counts_each_sign_up_of_an_ip_address(fakes: FakeServices) -> None:
    await sign_up(command=command(), services=fakes.services)

    assert fakes.attempts.attempts == [(AttemptKind.SIGNUP_BY_IP, hash_attempt_key(IP), START)]


async def test_refuses_a_sixth_sign_up_within_an_hour(fakes: FakeServices) -> None:
    for index in range(5):
        await sign_up(command=command(email=f"user{index}@maisonlumen.fr"), services=fakes.services)
        fakes.clock.advance(timedelta(minutes=10))

    with pytest.raises(TooManyAttemptsError) as refusal:
        await sign_up(command=command(email="late@maisonlumen.fr"), services=fakes.services)

    assert refusal.value.retry_after == timedelta(minutes=10)
    assert "late@maisonlumen.fr" not in fakes.accounts.users


async def test_lets_the_sign_ups_go_again_after_the_window(fakes: FakeServices) -> None:
    for index in range(5):
        await sign_up(command=command(email=f"user{index}@maisonlumen.fr"), services=fakes.services)
    fakes.clock.advance(timedelta(hours=1))

    await sign_up(command=command(email="later@maisonlumen.fr"), services=fakes.services)

    assert "later@maisonlumen.fr" in fakes.accounts.users


async def test_does_not_limit_an_unknown_ip_address(fakes: FakeServices) -> None:
    for index in range(6):
        await sign_up(
            command=command(email=f"user{index}@maisonlumen.fr", ip=None), services=fakes.services
        )

    assert len(fakes.accounts.users) == 6
    assert fakes.attempts.attempts == []


async def test_limits_each_ip_address_apart(fakes: FakeServices) -> None:
    for index in range(5):
        await sign_up(command=command(email=f"user{index}@maisonlumen.fr"), services=fakes.services)

    await sign_up(
        command=command(email="other@maisonlumen.fr", ip="198.51.100.4"), services=fakes.services
    )

    assert "other@maisonlumen.fr" in fakes.accounts.users


@pytest.mark.parametrize("signups_per_hour", [1, 8])
async def test_follows_the_limit_of_the_settings(signups_per_hour: int) -> None:
    fakes = FakeServices(attempt_limits=attempt_limits(signups_per_hour=signups_per_hour))
    for index in range(signups_per_hour):
        await sign_up(command=command(email=f"user{index}@maisonlumen.fr"), services=fakes.services)

    with pytest.raises(TooManyAttemptsError) as refusal:
        await sign_up(command=command(email="late@maisonlumen.fr"), services=fakes.services)

    assert refusal.value.retry_after == timedelta(hours=1)
    assert len(fakes.accounts.users) == signups_per_hour
