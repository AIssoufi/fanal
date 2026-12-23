"""Tests of the shared demo account, which keeps its address and its password whatever a
visitor tries, on in-memory doubles."""

import pytest

from fanal.application.auth.demo_session import DemoSessionCommand, open_demo_session
from fanal.application.auth.errors import DemoAccountLockedError
from fanal.application.auth.ports import AccessClaims, ProfileChanges
from fanal.application.auth.request_password_reset import (
    PasswordResetCommand,
    request_password_reset,
)
from fanal.application.profile.change_password import PasswordChange, change_password
from fanal.application.profile.update_profile import update_profile
from fanal.domain.attempts import AttemptKind
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DemoLock
from tests.application.auth.fakes import FakeServices, FakeUser

pytestmark = pytest.mark.anyio

IP = "203.0.113.7"
"""IP address of the visitor of the tests (documentation range)."""

NEW_PASSWORD = "Phare2027"  # noqa: S105 (password of the tests)
"""Password that a visitor tries to give the shared account."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, with the shared demo account."""
    fakes = FakeServices()
    fakes.accounts.add_demo_visitor()
    return fakes


@pytest.fixture
def visitor(fakes: FakeServices) -> FakeUser:
    """The shared demo account."""
    return fakes.accounts.users[DEMO_VISITOR_EMAIL]


async def open_demo(fakes: FakeServices) -> AccessClaims:
    """Open a demo session, and return what its access token tells."""
    grant = await open_demo_session(
        command=DemoSessionCommand(client_ip=IP), services=fakes.services
    )
    return fakes.access_tokens.read(grant.access_token, now=fakes.clock.now())


@pytest.mark.parametrize("email", ["lea@maisonlumen.fr", "visiteur@example.com", " LEA@x.fr "])
async def test_keeps_the_address_of_the_shared_account(
    fakes: FakeServices, visitor: FakeUser, email: str
) -> None:
    caller = await open_demo(fakes)

    with pytest.raises(DemoAccountLockedError, match=DemoLock.EMAIL):
        await update_profile(
            caller=caller, changes=ProfileChanges(email=email), services=fakes.services
        )

    assert visitor.email == DEMO_VISITOR_EMAIL


async def test_refuses_the_whole_change_with_a_new_address(
    fakes: FakeServices, visitor: FakeUser
) -> None:
    caller = await open_demo(fakes)

    with pytest.raises(DemoAccountLockedError):
        await update_profile(
            caller=caller,
            changes=ProfileChanges(name="Léa", email="lea@maisonlumen.fr"),
            services=fakes.services,
        )

    assert visitor.name == "Visiteur Démo"


@pytest.mark.parametrize("email", [DEMO_VISITOR_EMAIL, " Demo@MaisonLumen.fr ", None])
async def test_lets_the_name_and_the_time_zone_change(
    fakes: FakeServices, visitor: FakeUser, email: str | None
) -> None:
    caller = await open_demo(fakes)

    profile = await update_profile(
        caller=caller,
        changes=ProfileChanges(name="Léa", email=email, time_zone="America/Montreal"),
        services=fakes.services,
    )

    details = profile.details
    assert (details.name, details.email, details.time_zone) == (
        "Léa",
        DEMO_VISITOR_EMAIL,
        "America/Montreal",
    )
    assert visitor.email == DEMO_VISITOR_EMAIL


@pytest.mark.parametrize("current_password", [None, "", "Lanterne2026"])
async def test_keeps_the_password_of_the_shared_account(
    fakes: FakeServices, visitor: FakeUser, current_password: str | None
) -> None:
    caller = await open_demo(fakes)
    other_visitor = await open_demo(fakes)

    with pytest.raises(DemoAccountLockedError, match=DemoLock.PASSWORD):
        await change_password(
            caller=caller,
            command=PasswordChange(
                current_password=current_password, new_password=NEW_PASSWORD, client_ip=IP
            ),
            services=fakes.services,
        )

    assert visitor.password_hash is None
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 0
    sessions = {session.session_id for session in fakes.sessions.valid()}
    assert sessions == {caller.session_id, other_visitor.session_id}


@pytest.mark.parametrize("email", [DEMO_VISITOR_EMAIL, "  DEMO@maisonlumen.fr "])
async def test_sends_no_reset_link_to_the_shared_account(fakes: FakeServices, email: str) -> None:
    await request_password_reset(
        command=PasswordResetCommand(email=email, client_ip=IP), services=fakes.services
    )

    assert fakes.password_resets.links == []
    assert fakes.jobs.jobs == []
    assert fakes.attempts.count(AttemptKind.PASSWORD_RESET_BY_EMAIL) == 1
    assert fakes.unit_of_work.commits == 1
