"""Tests of the request of a password reset link, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import TooManyAttemptsError
from fanal.application.auth.request_password_reset import (
    PasswordResetCommand,
    request_password_reset,
)
from fanal.application.auth.tokens import hash_token
from fanal.domain.attempts import AttemptKind
from tests.application.auth.fakes import START, FakeServices

pytestmark = pytest.mark.anyio

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

IP = "203.0.113.7"
"""IP address of the visitor of the tests (documentation range)."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, with the account of Camille Roux."""
    fakes = FakeServices()
    fakes.accounts.add_user(email=EMAIL)
    return fakes


async def request(fakes: FakeServices, *, email: str = EMAIL, ip: str | None = IP) -> None:
    """Ask for a link for an address, from an IP address."""
    command = PasswordResetCommand(email=email, client_ip=ip)
    await request_password_reset(command=command, services=fakes.services)


async def test_sends_a_link_valid_for_an_hour(fakes: FakeServices) -> None:
    await request(fakes)

    [link] = fakes.password_resets.links
    [job] = fakes.jobs.jobs
    user = fakes.accounts.users[EMAIL]
    assert link.user_id == user.id
    assert link.expires_at == START + timedelta(hours=1)
    assert (job.kind, job.run_at) == ("send_email", START)
    assert job.payload == {
        "template": "password_reset",
        "to": EMAIL,
        "recipient_id": str(user.id),
        "name": "Camille Roux",
        "token": job.payload["token"],
    }
    assert link.token_hash == hash_token(job.payload["token"])
    assert job.payload["token"] not in link.token_hash
    assert fakes.unit_of_work.commits == 1


async def test_ends_the_same_way_without_an_account(fakes: FakeServices) -> None:
    await request(fakes, email="nobody@maisonlumen.fr")

    assert fakes.password_resets.links == []
    assert fakes.jobs.jobs == []
    assert fakes.unit_of_work.commits == 1


async def test_finds_the_account_whatever_the_case_of_the_address(fakes: FakeServices) -> None:
    await request(fakes, email="  Camille@MaisonLumen.fr ")

    [job] = fakes.jobs.jobs
    assert job.payload["to"] == EMAIL


async def test_replaces_the_previous_link(fakes: FakeServices) -> None:
    await request(fakes)
    fakes.clock.advance(timedelta(minutes=10))
    await request(fakes)

    [link] = fakes.password_resets.links
    first, second = fakes.jobs.jobs
    assert link.token_hash == hash_token(second.payload["token"])
    assert link.expires_at == START + timedelta(minutes=70)
    assert first.payload["token"] != second.payload["token"]


async def test_waits_after_three_requests_for_an_address_within_an_hour(
    fakes: FakeServices,
) -> None:
    for minutes in (0, 10, 20):
        fakes.clock.current = START + timedelta(minutes=minutes)
        await request(fakes, ip=None)

    with pytest.raises(TooManyAttemptsError) as error:
        await request(fakes, ip=None)

    assert error.value.retry_after == timedelta(minutes=40)
    assert len(fakes.jobs.jobs) == 3
    fakes.clock.current = START + timedelta(hours=1)
    await request(fakes, ip=None)
    assert len(fakes.jobs.jobs) == 4


async def test_counts_the_requests_for_an_address_without_account(fakes: FakeServices) -> None:
    for _ in range(3):
        await request(fakes, email="nobody@maisonlumen.fr")

    with pytest.raises(TooManyAttemptsError):
        await request(fakes, email="nobody@maisonlumen.fr")

    await request(fakes)
    assert fakes.attempts.count(AttemptKind.PASSWORD_RESET_BY_EMAIL) == 4


async def test_waits_after_ten_requests_from_an_ip_address(fakes: FakeServices) -> None:
    for index in range(10):
        await request(fakes, email=f"visitor{index}@maisonlumen.fr")

    with pytest.raises(TooManyAttemptsError):
        await request(fakes)

    assert fakes.jobs.jobs == []
    await request(fakes, ip="198.51.100.4")
    assert len(fakes.jobs.jobs) == 1
