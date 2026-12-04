"""Tests of the reading of a password reset link, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import InvalidResetLinkError
from fanal.application.auth.read_password_reset import read_password_reset
from tests.application.auth.fakes import START, FakeServices

pytestmark = pytest.mark.anyio

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the link of the tests."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, with the account of Camille Roux and a link of theirs."""
    fakes = FakeServices()
    user = fakes.accounts.add_user(email=EMAIL)
    fakes.password_resets.add_link(
        user_id=user.id, token=TOKEN, expires_at=START + timedelta(hours=1)
    )
    return fakes


async def test_tells_the_address_of_the_account(fakes: FakeServices) -> None:
    fakes.clock.advance(timedelta(minutes=59, seconds=59))

    assert await read_password_reset(token=TOKEN, services=fakes.services) == EMAIL
    assert len(fakes.password_resets.links) == 1
    assert fakes.unit_of_work.commits == 0


async def test_tells_the_current_address_of_the_account(fakes: FakeServices) -> None:
    user = fakes.accounts.users.pop(EMAIL)
    user.email = "camille@lumen.fr"
    fakes.accounts.users[user.email] = user

    assert await read_password_reset(token=TOKEN, services=fakes.services) == "camille@lumen.fr"


@pytest.mark.parametrize("token", ["", "unknown", TOKEN.lower()])
async def test_refuses_an_unknown_link(fakes: FakeServices, token: str) -> None:
    with pytest.raises(InvalidResetLinkError):
        await read_password_reset(token=token, services=fakes.services)


async def test_refuses_a_link_once_an_hour_passed(fakes: FakeServices) -> None:
    fakes.clock.advance(timedelta(hours=1))

    with pytest.raises(InvalidResetLinkError):
        await read_password_reset(token=TOKEN, services=fakes.services)
