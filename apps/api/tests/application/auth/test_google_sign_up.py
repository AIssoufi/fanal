"""Tests of the sign-up with Google, on in-memory doubles: the step reads the address that Google
verified, then creates its account without a password, or tells why it cannot."""

from datetime import timedelta

import pytest

from fanal.adapters.security.sign_in_seal import JwtSignInSeal, JwtSignUpSeal
from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.errors import (
    EmailTakenError,
    GoogleSignUpExpiredError,
    NameRequiredError,
    TooManyAttemptsError,
)
from fanal.application.auth.google_sign_up import (
    GoogleSignUpCommand,
    finish_google_sign_up,
    read_google_sign_up,
)
from fanal.application.auth.ports import PendingGoogleSignIn, PendingGoogleSignUp
from fanal.application.auth.sessions import hash_refresh_token
from fanal.domain.attempts import AttemptKind
from fanal.domain.oauth import SIGN_UP_LIFETIME
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeServices
from tests.application.auth.google_fakes import SEAL_SECRET

pytestmark = pytest.mark.anyio

IP = "203.0.113.7"
"""IP address of the visitor of the tests (documentation range)."""

EMAIL = "jade.morel@gmail.com"
"""Address that Google verified, without an account of Fanal."""

SEAL = JwtSignUpSeal(secret=SEAL_SECRET)
"""Seal of the API of the tests."""

OTHER_SECRET = "another-secret-of-another-api-0123456789"  # noqa: S105 (secret of the tests)
"""Secret of another API."""


def sealed_sign_up(
    *, name: str | None = "Jade Morel", persistent: bool = False, email: str = EMAIL
) -> str:
    """Return the cookie of the sign-up that the end of a sign-in with Google sets at `START`."""
    pending = PendingGoogleSignUp(
        email=email, name=name, persistent=persistent, expires_at=START + SIGN_UP_LIFETIME
    )
    return SEAL.seal(pending)


def command(
    *,
    sealed: str | None = None,
    name: str | None = None,
    workspace_name: str = "Atelier Morel",
    ip: str | None = IP,
) -> GoogleSignUpCommand:
    """Return what the step of the sign-up sends, with the cookie of Jade unless another is
    given."""
    return GoogleSignUpCommand(
        sealed=sealed_sign_up() if sealed is None else sealed,
        name=name,
        workspace_name=workspace_name,
        client_ip=ip,
    )


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, without any account."""
    return FakeServices()


def test_reads_the_address_and_the_name_of_google() -> None:
    pending = read_google_sign_up(sealed=sealed_sign_up(), seal=SEAL, now=START)

    assert pending.email == EMAIL
    assert pending.name == "Jade Morel"


def test_reads_an_address_without_a_name() -> None:
    pending = read_google_sign_up(sealed=sealed_sign_up(name=None), seal=SEAL, now=START)

    assert pending.name is None


def test_reads_the_address_until_its_last_second() -> None:
    last_second = START + SIGN_UP_LIFETIME - timedelta(seconds=1)

    pending = read_google_sign_up(sealed=sealed_sign_up(), seal=SEAL, now=last_second)

    assert pending.email == EMAIL


@pytest.mark.parametrize(
    "sealed",
    [
        None,
        "",
        "not-a-seal",
        JwtSignUpSeal(secret=OTHER_SECRET).seal(
            PendingGoogleSignUp(
                email=EMAIL, name=None, persistent=False, expires_at=START + SIGN_UP_LIFETIME
            )
        ),
        JwtSignInSeal(secret=SEAL_SECRET).seal(
            PendingGoogleSignIn(
                state="state",
                nonce="nonce",
                code_verifier="verifier",
                persistent=False,
                return_path="/",
                expires_at=START + SIGN_UP_LIFETIME,
            )
        ),
    ],
    ids=["no-cookie", "empty", "malformed", "other-secret", "seal-of-a-sign-in"],
)
def test_refuses_a_missing_or_foreign_cookie(sealed: str | None) -> None:
    with pytest.raises(GoogleSignUpExpiredError):
        read_google_sign_up(sealed=sealed, seal=SEAL, now=START)


def test_refuses_a_sign_up_that_waited_too_long() -> None:
    with pytest.raises(GoogleSignUpExpiredError):
        read_google_sign_up(sealed=sealed_sign_up(), seal=SEAL, now=START + SIGN_UP_LIFETIME)


async def test_creates_the_admin_of_a_new_workspace_without_a_password(
    fakes: FakeServices,
) -> None:
    grant = await finish_google_sign_up(command=command(), seal=SEAL, services=fakes.services)

    user = fakes.accounts.users[EMAIL]
    assert user.password_hash is None
    assert user.name == "Jade Morel"
    assert grant.identity.user_id == user.id
    assert grant.identity.email == EMAIL
    assert grant.identity.name == "Jade Morel"
    assert grant.identity.workspace_name == "Atelier Morel"
    assert grant.identity.role is Role.ADMIN


async def test_opens_a_session_that_ends_with_the_browser_by_default(fakes: FakeServices) -> None:
    grant = await finish_google_sign_up(command=command(), seal=SEAL, services=fakes.services)

    [session] = fakes.sessions.sessions
    assert session.token_hash == hash_refresh_token(grant.refresh_token)
    assert not grant.persistent
    assert session.expires_at == START + timedelta(hours=12)
    assert fakes.unit_of_work.commits == 1


async def test_keeps_the_choice_to_stay_signed_in(fakes: FakeServices) -> None:
    sealed = sealed_sign_up(persistent=True)

    grant = await finish_google_sign_up(
        command=command(sealed=sealed), seal=SEAL, services=fakes.services
    )

    [session] = fakes.sessions.sessions
    assert grant.persistent
    assert session.persistent
    assert session.expires_at == START + timedelta(days=30)


async def test_prefers_the_name_of_google_to_the_one_typed(fakes: FakeServices) -> None:
    grant = await finish_google_sign_up(
        command=command(name="Someone Else"), seal=SEAL, services=fakes.services
    )

    assert grant.identity.name == "Jade Morel"


async def test_takes_the_name_typed_when_google_gave_none(fakes: FakeServices) -> None:
    sealed = sealed_sign_up(name=None)

    grant = await finish_google_sign_up(
        command=command(sealed=sealed, name="  Jade Morel "), seal=SEAL, services=fakes.services
    )

    assert grant.identity.name == "Jade Morel"
    assert fakes.accounts.users[EMAIL].name == "Jade Morel"


async def test_refuses_a_sign_up_without_any_name(fakes: FakeServices) -> None:
    sealed = sealed_sign_up(name=None)

    with pytest.raises(NameRequiredError):
        await finish_google_sign_up(
            command=command(sealed=sealed, name=None), seal=SEAL, services=fakes.services
        )

    assert fakes.accounts.users == {}
    assert fakes.attempts.attempts == []


async def test_drops_the_blanks_around_the_name_of_the_workspace(fakes: FakeServices) -> None:
    grant = await finish_google_sign_up(
        command=command(workspace_name="  Atelier Morel  "), seal=SEAL, services=fakes.services
    )

    assert grant.identity.workspace_name == "Atelier Morel"


async def test_refuses_an_expired_sign_up_without_counting_it(fakes: FakeServices) -> None:
    fakes.clock.advance(SIGN_UP_LIFETIME)

    with pytest.raises(GoogleSignUpExpiredError):
        await finish_google_sign_up(command=command(), seal=SEAL, services=fakes.services)

    assert fakes.accounts.users == {}
    assert fakes.attempts.attempts == []


async def test_refuses_an_address_that_an_account_took_meanwhile(fakes: FakeServices) -> None:
    fakes.accounts.add_user(email=EMAIL)

    with pytest.raises(EmailTakenError):
        await finish_google_sign_up(command=command(), seal=SEAL, services=fakes.services)

    assert fakes.sessions.sessions == []
    assert fakes.attempts.count(AttemptKind.SIGNUP_BY_IP) == 1
    assert fakes.unit_of_work.commits == 1


async def test_counts_the_sign_up_of_the_ip_address(fakes: FakeServices) -> None:
    await finish_google_sign_up(command=command(), seal=SEAL, services=fakes.services)

    assert fakes.attempts.attempts == [(AttemptKind.SIGNUP_BY_IP, hash_attempt_key(IP), START)]


async def test_does_not_limit_an_unknown_ip_address(fakes: FakeServices) -> None:
    await finish_google_sign_up(command=command(ip=None), seal=SEAL, services=fakes.services)

    assert EMAIL in fakes.accounts.users
    assert fakes.attempts.attempts == []


async def test_refuses_a_sign_up_past_the_limit_of_the_ip_address(fakes: FakeServices) -> None:
    for index in range(5):
        await finish_google_sign_up(
            command=command(sealed=sealed_sign_up(email=f"user{index}@gmail.com")),
            seal=SEAL,
            services=fakes.services,
        )

    with pytest.raises(TooManyAttemptsError) as refusal:
        await finish_google_sign_up(command=command(), seal=SEAL, services=fakes.services)

    assert refusal.value.retry_after == timedelta(hours=1)
    assert EMAIL not in fakes.accounts.users
