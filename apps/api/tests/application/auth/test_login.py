"""Tests of the sign-in use case, on in-memory doubles."""

import uuid
from datetime import timedelta

import pytest

from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.errors import (
    InvalidCredentialsError,
    NoWorkspaceError,
    TooManyAttemptsError,
)
from fanal.application.auth.login import LoginCommand, failure_keys, log_in
from fanal.domain.attempts import AttemptKind
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import (
    HASH_PREFIX,
    OLD_HASH_PREFIX,
    PASSWORD,
    START,
    FakeServices,
    FakeUser,
)

pytestmark = pytest.mark.anyio

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

WRONG = PASSWORD.lower()
"""A wrong password: the right one without its capital."""

IP = "203.0.113.7"
"""IP address of the visitor of the tests (documentation range)."""


def command(
    *,
    email: str = EMAIL,
    password: str = PASSWORD,
    persistent: bool = False,
    ip: str | None = IP,
) -> LoginCommand:
    """Return a sign-in, with the right address and password by default."""
    return LoginCommand(email=email, password=password, persistent=persistent, client_ip=ip)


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


async def fail(fakes: FakeServices, *, times: int, ip: str | None = IP) -> None:
    """Sign in with a wrong password, `times` times, from `ip`."""
    for _ in range(times):
        with pytest.raises(InvalidCredentialsError):
            await log_in(command=command(password=WRONG, ip=ip), services=fakes.services)


async def test_opens_a_session_on_the_first_workspace(fakes: FakeServices, user: FakeUser) -> None:
    user.workspaces.append((uuid.uuid4(), "Atelier Lumen", Role.EDITOR))

    grant = await log_in(command=command(), services=fakes.services)

    assert grant.identity.user_id == user.id
    assert grant.identity.workspace_name == "Maison Lumen"
    assert [session.user_id for session in fakes.sessions.sessions] == [user.id]
    assert fakes.unit_of_work.commits == 1


@pytest.mark.parametrize(
    ("persistent", "lifetime"), [(True, timedelta(days=30)), (False, timedelta(hours=12))]
)
async def test_keeps_the_choice_to_stay_signed_in(
    fakes: FakeServices, persistent: bool, lifetime: timedelta
) -> None:
    grant = await log_in(command=command(persistent=persistent), services=fakes.services)

    [session] = fakes.sessions.sessions
    assert grant.persistent is persistent
    assert session.persistent is persistent
    assert session.expires_at == START + lifetime


async def test_finds_the_account_in_any_case(fakes: FakeServices, user: FakeUser) -> None:
    grant = await log_in(command=command(email=" Camille@MaisonLumen.FR "), services=fakes.services)

    assert grant.identity.user_id == user.id


@pytest.mark.parametrize("password", ["wrong", "lanterne2026", "", PASSWORD + " "])
async def test_refuses_a_wrong_password(fakes: FakeServices, password: str) -> None:
    with pytest.raises(InvalidCredentialsError):
        await log_in(command=command(password=password), services=fakes.services)

    assert fakes.sessions.sessions == []


async def test_checks_a_dummy_hash_for_an_unknown_address(fakes: FakeServices) -> None:
    with pytest.raises(InvalidCredentialsError):
        await log_in(command=command(email="nobody@maisonlumen.fr"), services=fakes.services)

    assert fakes.passwords.checked == [None]


async def test_refuses_an_account_without_password(fakes: FakeServices, user: FakeUser) -> None:
    user.password_hash = None

    with pytest.raises(InvalidCredentialsError):
        await log_in(command=command(), services=fakes.services)


async def test_counts_a_failure_for_the_address_and_the_ip(fakes: FakeServices) -> None:
    await fail(fakes, times=1)

    assert sorted(fakes.attempts.attempts) == sorted(
        [
            (AttemptKind.LOGIN_FAILURE_BY_EMAIL, hash_attempt_key(EMAIL), START),
            (AttemptKind.LOGIN_FAILURE_BY_IP, hash_attempt_key(IP), START),
        ]
    )
    assert fakes.unit_of_work.commits == 1


async def test_counts_an_unknown_address_as_a_failure(fakes: FakeServices) -> None:
    with pytest.raises(InvalidCredentialsError):
        await log_in(command=command(email="nobody@maisonlumen.fr"), services=fakes.services)

    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 1


async def test_refuses_a_sixth_try_after_five_failures(fakes: FakeServices) -> None:
    await fail(fakes, times=4)
    fakes.clock.advance(timedelta(minutes=5))
    await fail(fakes, times=1)

    with pytest.raises(TooManyAttemptsError) as refusal:
        await log_in(command=command(), services=fakes.services)

    assert refusal.value.retry_after == timedelta(minutes=10)
    assert fakes.sessions.sessions == []


async def test_refuses_the_right_password_from_another_ip_too(fakes: FakeServices) -> None:
    await fail(fakes, times=5)

    with pytest.raises(TooManyAttemptsError):
        await log_in(command=command(ip="198.51.100.4"), services=fakes.services)


async def test_lets_the_address_try_again_after_the_window(fakes: FakeServices) -> None:
    await fail(fakes, times=5)
    fakes.clock.advance(timedelta(minutes=15))

    grant = await log_in(command=command(), services=fakes.services)

    assert grant.identity.email == EMAIL


async def test_refuses_an_ip_address_after_twenty_failures(fakes: FakeServices) -> None:
    for index in range(20):
        with pytest.raises(InvalidCredentialsError):
            await log_in(
                command=command(email=f"user{index}@maisonlumen.fr"), services=fakes.services
            )

    with pytest.raises(TooManyAttemptsError):
        await log_in(command=command(), services=fakes.services)


async def test_forgets_the_failures_of_the_address_after_a_success(
    fakes: FakeServices,
) -> None:
    await fail(fakes, times=4)

    await log_in(command=command(), services=fakes.services)

    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 0
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_IP) == 4


async def test_does_not_count_the_ip_when_unknown(fakes: FakeServices) -> None:
    await fail(fakes, times=1, ip=None)

    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_IP) == 0
    assert failure_keys(email=EMAIL, client_ip=None)[0].kind is AttemptKind.LOGIN_FAILURE_BY_EMAIL


async def test_rehashes_a_password_hashed_with_older_settings(
    fakes: FakeServices, user: FakeUser
) -> None:
    user.password_hash = OLD_HASH_PREFIX + PASSWORD

    await log_in(command=command(), services=fakes.services)

    assert user.password_hash == HASH_PREFIX + PASSWORD


async def test_keeps_a_current_hash(fakes: FakeServices, user: FakeUser) -> None:
    await log_in(command=command(), services=fakes.services)

    assert user.password_hash == HASH_PREFIX + PASSWORD


async def test_refuses_an_account_without_workspace(fakes: FakeServices, user: FakeUser) -> None:
    user.workspaces.clear()

    with pytest.raises(NoWorkspaceError):
        await log_in(command=command(), services=fakes.services)

    assert fakes.sessions.sessions == []
