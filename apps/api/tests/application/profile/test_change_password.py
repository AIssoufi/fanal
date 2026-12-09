"""Tests of the change of the password of the signed-in user, on in-memory doubles."""

import uuid
from datetime import timedelta

import pytest

from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.errors import (
    CurrentPasswordMissingError,
    InvalidAccessTokenError,
    InvalidCredentialsError,
    TooManyAttemptsError,
    WrongPasswordError,
)
from fanal.application.auth.login import LoginCommand, log_in
from fanal.application.auth.ports import AccessClaims
from fanal.application.profile.change_password import PasswordChange, change_password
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

NEW_PASSWORD = "Phare2027"  # noqa: S105 (password of the tests)
"""Password that replaces the first one."""

WRONG_PASSWORD = "Wrong2026"  # noqa: S105 (password of the tests)
"""A password that follows the rules but is not the one of the account."""

IP = "203.0.113.7"
"""IP address of the caller of the tests (documentation range)."""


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


async def sign_in(fakes: FakeServices) -> AccessClaims:
    """Open a session of Camille Roux, and return what its access token tells."""
    command = LoginCommand(email=EMAIL, password=PASSWORD, persistent=True, client_ip=None)
    grant = await log_in(command=command, services=fakes.services)
    return fakes.access_tokens.read(grant.access_token, now=fakes.clock.now())


async def change(
    fakes: FakeServices, caller: AccessClaims, *, current_password: str | None = PASSWORD
) -> None:
    """Change the password of the caller from `current_password` to the new one."""
    command = PasswordChange(
        current_password=current_password, new_password=NEW_PASSWORD, client_ip=IP
    )
    await change_password(caller=caller, command=command, services=fakes.services)


async def test_replaces_the_password(fakes: FakeServices, user: FakeUser) -> None:
    caller = await sign_in(fakes)
    fakes.clock.advance(timedelta(minutes=5))

    await change(fakes, caller)

    assert user.password_hash == HASH_PREFIX + NEW_PASSWORD
    assert user.password_changed_at == START + timedelta(minutes=5)


async def test_closes_the_other_sessions_and_keeps_the_caller_s(fakes: FakeServices) -> None:
    await sign_in(fakes)
    caller = await sign_in(fakes)
    await sign_in(fakes)

    await change(fakes, caller)

    [kept] = fakes.sessions.valid()
    assert kept.session_id == caller.session_id
    assert len(fakes.sessions.sessions) == 3


async def test_refuses_a_wrong_current_password(fakes: FakeServices, user: FakeUser) -> None:
    caller = await sign_in(fakes)

    with pytest.raises(WrongPasswordError):
        await change(fakes, caller, current_password=PASSWORD.lower())

    assert user.password_hash == HASH_PREFIX + PASSWORD
    assert user.password_changed_at == SIGNED_UP_AT
    assert len(fakes.sessions.valid()) == 1
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 1
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_IP) == 1


async def test_refuses_a_missing_current_password_without_counting_it(
    fakes: FakeServices, user: FakeUser
) -> None:
    caller = await sign_in(fakes)

    with pytest.raises(CurrentPasswordMissingError):
        await change(fakes, caller, current_password=None)

    assert user.password_hash == HASH_PREFIX + PASSWORD
    assert len(fakes.passwords.checked) == 1  # the sign-in only
    assert fakes.attempts.attempts == []


async def test_lets_an_account_without_password_choose_its_first(
    fakes: FakeServices, user: FakeUser
) -> None:
    await sign_in(fakes)
    caller = await sign_in(fakes)
    user.password_hash = None
    fakes.clock.advance(timedelta(minutes=5))

    await change(fakes, caller, current_password=None)

    assert user.password_hash == HASH_PREFIX + NEW_PASSWORD
    assert user.password_changed_at == START + timedelta(minutes=5)
    [kept] = fakes.sessions.valid()
    assert kept.session_id == caller.session_id
    assert len(fakes.passwords.checked) == 2  # the two sign-ins only
    assert fakes.attempts.attempts == []


async def test_ignores_a_current_password_of_an_account_without_one(
    fakes: FakeServices, user: FakeUser
) -> None:
    caller = await sign_in(fakes)
    user.password_hash = None

    await change(fakes, caller, current_password=WRONG_PASSWORD)

    assert user.password_hash == HASH_PREFIX + NEW_PASSWORD
    assert fakes.attempts.attempts == []


async def test_lets_an_account_without_password_choose_one_while_its_address_waits(
    fakes: FakeServices, user: FakeUser
) -> None:
    caller = await sign_in(fakes)
    user.password_hash = None
    command = LoginCommand(email=EMAIL, password=WRONG_PASSWORD, persistent=False, client_ip=IP)
    for _ in range(5):
        with pytest.raises(InvalidCredentialsError):
            await log_in(command=command, services=fakes.services)
    with pytest.raises(TooManyAttemptsError):
        await log_in(command=command, services=fakes.services)

    await change(fakes, caller, current_password=None)

    assert user.password_hash == HASH_PREFIX + NEW_PASSWORD


async def test_waits_after_five_wrong_passwords_like_a_sign_in(fakes: FakeServices) -> None:
    caller = await sign_in(fakes)
    for _ in range(5):
        with pytest.raises(WrongPasswordError):
            await change(fakes, caller, current_password=WRONG_PASSWORD)

    with pytest.raises(TooManyAttemptsError):
        await change(fakes, caller)

    assert len(fakes.passwords.checked) == 6  # the sign-in and the five wrong passwords


async def test_forgets_the_failures_of_the_address_once_changed(fakes: FakeServices) -> None:
    caller = await sign_in(fakes)
    with pytest.raises(WrongPasswordError):
        await change(fakes, caller, current_password=WRONG_PASSWORD)

    await change(fakes, caller)

    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 0
    ip_key = hash_attempt_key(IP)
    assert [key for kind, key, _ in fakes.attempts.attempts] == [ip_key]


async def test_refuses_a_token_of_an_account_that_no_longer_exists(fakes: FakeServices) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await change(fakes, caller)
