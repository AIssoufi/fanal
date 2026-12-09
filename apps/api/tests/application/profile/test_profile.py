"""Tests of the reading and the change of the profile, on in-memory doubles."""

import uuid
from datetime import timedelta

import pytest

from fanal.application.auth.errors import EmailTakenError, InvalidAccessTokenError
from fanal.application.auth.login import LoginCommand, log_in
from fanal.application.auth.ports import AccessClaims, ProfileChanges, StoredProfile
from fanal.application.profile.read_profile import Profile, read_profile
from fanal.application.profile.update_profile import update_profile
from tests.application.auth.fakes import PASSWORD, SIGNED_UP_AT, START, FakeServices, FakeUser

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


async def sign_in(fakes: FakeServices) -> AccessClaims:
    """Open a session of Camille Roux, and return what its access token tells."""
    command = LoginCommand(email=EMAIL, password=PASSWORD, persistent=False, client_ip=None)
    grant = await log_in(command=command, services=fakes.services)
    return fakes.access_tokens.read(grant.access_token, now=fakes.clock.now())


async def test_reads_the_profile_and_the_start_of_the_session(
    fakes: FakeServices, user: FakeUser
) -> None:
    caller = await sign_in(fakes)
    fakes.clock.advance(timedelta(days=2))

    profile = await read_profile(caller=caller, services=fakes.services)

    assert profile == Profile(
        details=StoredProfile(
            user_id=user.id,
            email=EMAIL,
            name="Camille Roux",
            time_zone="Europe/Paris",
            password_changed_at=SIGNED_UP_AT,
            has_password=True,
        ),
        session_started_at=START,
    )


async def test_tells_that_an_account_has_no_password(fakes: FakeServices, user: FakeUser) -> None:
    caller = await sign_in(fakes)
    user.password_hash = None

    profile = await read_profile(caller=caller, services=fakes.services)

    assert profile.details.has_password is False


async def test_reads_a_profile_whose_session_is_unknown(
    fakes: FakeServices, user: FakeUser
) -> None:
    caller = AccessClaims(user_id=user.id, session_id=uuid.uuid4())

    profile = await read_profile(caller=caller, services=fakes.services)

    assert profile.session_started_at is None


async def test_refuses_a_token_of_an_account_that_no_longer_exists(fakes: FakeServices) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError, match="no account"):
        await read_profile(caller=caller, services=fakes.services)
    with pytest.raises(InvalidAccessTokenError):
        await update_profile(caller=caller, changes=ProfileChanges(), services=fakes.services)


async def test_changes_the_values_given(fakes: FakeServices, user: FakeUser) -> None:
    caller = await sign_in(fakes)
    changes = ProfileChanges(
        name="  Camille Roux-Martin ", email=" Camille@Lumen.fr", time_zone="Indian/Comoro"
    )

    profile = await update_profile(caller=caller, changes=changes, services=fakes.services)

    assert (user.name, user.email, user.time_zone) == (
        "Camille Roux-Martin",
        "camille@lumen.fr",
        "Indian/Comoro",
    )
    assert profile.details.email == "camille@lumen.fr"
    assert profile.session_started_at == START
    assert fakes.unit_of_work.commits == 2  # the sign-in, then the change


async def test_keeps_the_values_left_out(fakes: FakeServices, user: FakeUser) -> None:
    caller = await sign_in(fakes)

    await update_profile(
        caller=caller, changes=ProfileChanges(time_zone="America/Montreal"), services=fakes.services
    )

    assert (user.name, user.email, user.time_zone) == (
        "Camille Roux",
        EMAIL,
        "America/Montreal",
    )


async def test_keeps_the_address_in_another_case(fakes: FakeServices, user: FakeUser) -> None:
    caller = await sign_in(fakes)

    await update_profile(
        caller=caller,
        changes=ProfileChanges(email="CAMILLE@maisonlumen.fr"),
        services=fakes.services,
    )

    assert user.email == EMAIL


async def test_refuses_the_address_of_another_account(fakes: FakeServices, user: FakeUser) -> None:
    fakes.accounts.add_user(email="hugo@maisonlumen.fr")
    caller = await sign_in(fakes)

    with pytest.raises(EmailTakenError):
        await update_profile(
            caller=caller,
            changes=ProfileChanges(name="Hugo", email="Hugo@MaisonLumen.fr"),
            services=fakes.services,
        )

    assert (user.name, user.email) == ("Camille Roux", EMAIL)
    assert fakes.unit_of_work.commits == 1  # the sign-in only
