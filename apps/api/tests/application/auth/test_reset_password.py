"""Tests of the choice of a new password with a reset link, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.errors import InvalidResetLinkError
from fanal.application.auth.login import LoginCommand, log_in
from fanal.application.auth.reset_password import PasswordResetConfirmation, reset_password
from fanal.application.auth.tokens import hash_token
from fanal.domain.attempts import AttemptKind
from tests.application.auth.fakes import (
    HASH_PREFIX,
    PASSWORD,
    SIGNED_UP_AT,
    START,
    FakeServices,
    FakeUser,
)

pytestmark = pytest.mark.anyio

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the link of the tests."""

NEW_PASSWORD = "Phare2027"  # noqa: S105 (password of the tests)
"""Password chosen with the link."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, with the account of Camille Roux and a link of theirs."""
    fakes = FakeServices()
    user = fakes.accounts.add_user(email=EMAIL)
    fakes.password_resets.add_link(
        user_id=user.id, token=TOKEN, expires_at=START + timedelta(hours=1)
    )
    return fakes


@pytest.fixture
def user(fakes: FakeServices) -> FakeUser:
    """Account of Camille Roux."""
    return fakes.accounts.users[EMAIL]


async def reset(fakes: FakeServices, *, token: str = TOKEN) -> None:
    """Choose the new password with a link."""
    command = PasswordResetConfirmation(token=token, password=NEW_PASSWORD)
    await reset_password(command=command, services=fakes.services)


async def sign_in(fakes: FakeServices) -> None:
    """Open a session of Camille Roux with their first password."""
    command = LoginCommand(email=EMAIL, password=PASSWORD, persistent=True, client_ip=None)
    await log_in(command=command, services=fakes.services)


async def test_replaces_the_password(fakes: FakeServices, user: FakeUser) -> None:
    fakes.clock.advance(timedelta(minutes=30))

    await reset(fakes)

    assert user.password_hash == HASH_PREFIX + NEW_PASSWORD
    assert user.password_changed_at == START + timedelta(minutes=30)
    assert fakes.password_resets.locked == [hash_token(TOKEN)]
    assert fakes.unit_of_work.commits == 1


async def test_closes_every_session_of_the_account(fakes: FakeServices) -> None:
    await sign_in(fakes)
    await sign_in(fakes)
    other = fakes.accounts.add_user(email="hugo@maisonlumen.fr")
    await fakes.sessions.add(
        user_id=other.id,
        token_hash="h" * 64,
        expires_at=START + timedelta(days=1),
        persistent=False,
        session_id=other.id,
        session_started_at=START,
    )

    await reset(fakes)

    [still_open] = fakes.sessions.valid()
    assert still_open.user_id == other.id


async def test_serves_once(fakes: FakeServices, user: FakeUser) -> None:
    await reset(fakes)

    with pytest.raises(InvalidResetLinkError):
        await reset(fakes)

    assert fakes.password_resets.links == []
    assert fakes.unit_of_work.commits == 1


async def test_forgets_the_failed_sign_ins_of_the_address(fakes: FakeServices) -> None:
    for kind, key in (
        (AttemptKind.LOGIN_FAILURE_BY_EMAIL, EMAIL),
        (AttemptKind.LOGIN_FAILURE_BY_IP, "203.0.113.7"),
    ):
        await fakes.attempts.record(kind=kind, key_hash=hash_attempt_key(key), now=START)

    await reset(fakes)

    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 0
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_IP) == 1


@pytest.mark.parametrize("token", ["", "unknown", TOKEN.upper()])
async def test_refuses_an_unknown_link(fakes: FakeServices, user: FakeUser, token: str) -> None:
    with pytest.raises(InvalidResetLinkError):
        await reset(fakes, token=token)

    assert user.password_hash == HASH_PREFIX + PASSWORD
    assert user.password_changed_at == SIGNED_UP_AT
    assert fakes.unit_of_work.commits == 0


async def test_refuses_an_expired_link(fakes: FakeServices, user: FakeUser) -> None:
    await sign_in(fakes)
    fakes.clock.advance(timedelta(hours=1))

    with pytest.raises(InvalidResetLinkError):
        await reset(fakes)

    assert user.password_hash == HASH_PREFIX + PASSWORD
    assert len(fakes.sessions.valid()) == 1
