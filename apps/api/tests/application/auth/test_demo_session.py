"""Tests of the session of the shared demo account, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.demo_session import DemoSessionCommand, open_demo_session
from fanal.application.auth.errors import (
    DemoUnavailableError,
    InvalidSessionError,
    TooManyAttemptsError,
)
from fanal.application.auth.login import LoginCommand, log_in
from fanal.application.auth.ports import SessionGrant
from fanal.application.auth.refresh_session import refresh_session
from fanal.application.auth.sessions import hash_refresh_token
from fanal.domain.attempts import AttemptKind
from fanal.domain.demo import DEMO_VISITOR_EMAIL
from fanal.domain.sessions import BROWSER_SESSION_LIFETIME
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import PASSWORD, START, FakeServices

pytestmark = pytest.mark.anyio

IP = "203.0.113.7"
"""IP address of the visitor of the tests (documentation range)."""

DEMO_SESSIONS_PER_HOUR = 10
"""Demo sessions that one IP address may open in an hour."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, with the shared demo account."""
    fakes = FakeServices()
    fakes.accounts.add_demo_visitor()
    return fakes


async def open_demo(fakes: FakeServices, *, ip: str | None = IP) -> SessionGrant:
    """Open a demo session from `ip`."""
    return await open_demo_session(
        command=DemoSessionCommand(client_ip=ip), services=fakes.services
    )


async def test_opens_a_browser_session_of_the_shared_account(fakes: FakeServices) -> None:
    visitor = fakes.accounts.users[DEMO_VISITOR_EMAIL]

    grant = await open_demo_session(
        command=DemoSessionCommand(client_ip=IP), services=fakes.services
    )

    assert grant.identity.user_id == visitor.id
    assert grant.identity.name == "Visiteur Démo"
    assert grant.identity.workspace_name == "Maison Lumen"
    assert grant.identity.role is Role.EDITOR
    assert not grant.identity.requires_review
    assert not grant.persistent
    assert grant.refresh_token_expires_at == START + BROWSER_SESSION_LIFETIME
    [session] = fakes.sessions.sessions
    assert session.user_id == visitor.id
    assert session.token_hash == hash_refresh_token(grant.refresh_token)
    assert fakes.unit_of_work.commits == 1


async def test_gives_each_visitor_a_session_of_their_own(fakes: FakeServices) -> None:
    first = await open_demo_session(
        command=DemoSessionCommand(client_ip=IP), services=fakes.services
    )
    second = await open_demo_session(
        command=DemoSessionCommand(client_ip="198.51.100.4"), services=fakes.services
    )

    assert first.refresh_token != second.refresh_token
    assert len({session.session_id for session in fakes.sessions.valid()}) == 2


async def test_counts_each_session_against_the_ip(fakes: FakeServices) -> None:
    await open_demo(fakes)

    assert fakes.attempts.count(AttemptKind.DEMO_SESSION_BY_IP) == 1
    assert fakes.attempts.attempts == [
        (AttemptKind.DEMO_SESSION_BY_IP, hash_attempt_key(IP), START)
    ]


async def test_refuses_the_session_past_the_limit_of_the_ip(fakes: FakeServices) -> None:
    for _ in range(DEMO_SESSIONS_PER_HOUR):
        await open_demo(fakes)

    with pytest.raises(TooManyAttemptsError) as refusal:
        await open_demo(fakes)

    assert refusal.value.retry_after == timedelta(hours=1)
    assert len(fakes.sessions.sessions) == DEMO_SESSIONS_PER_HOUR


async def test_lets_another_ip_in_once_one_reached_the_limit(fakes: FakeServices) -> None:
    for _ in range(DEMO_SESSIONS_PER_HOUR):
        await open_demo(fakes)

    await open_demo(fakes, ip="198.51.100.4")

    assert len(fakes.sessions.sessions) == DEMO_SESSIONS_PER_HOUR + 1


async def test_lets_the_ip_in_again_after_an_hour(fakes: FakeServices) -> None:
    for _ in range(DEMO_SESSIONS_PER_HOUR):
        await open_demo(fakes)
    fakes.clock.advance(timedelta(hours=1))

    await open_demo(fakes)

    assert len(fakes.sessions.sessions) == DEMO_SESSIONS_PER_HOUR + 1


@pytest.mark.parametrize("ip", [None, ""])
async def test_counts_nothing_without_an_ip(fakes: FakeServices, ip: str | None) -> None:
    for _ in range(DEMO_SESSIONS_PER_HOUR + 1):
        await open_demo(fakes, ip=ip)

    assert fakes.attempts.count(AttemptKind.DEMO_SESSION_BY_IP) == 0
    assert len(fakes.sessions.sessions) == DEMO_SESSIONS_PER_HOUR + 1


async def test_answers_that_the_demo_is_missing_before_its_seed() -> None:
    fakes = FakeServices()

    with pytest.raises(DemoUnavailableError):
        await open_demo(fakes)

    assert fakes.sessions.sessions == []
    assert fakes.attempts.count(AttemptKind.DEMO_SESSION_BY_IP) == 1
    assert fakes.unit_of_work.commits == 1


async def test_answers_that_the_demo_is_missing_without_its_workspace() -> None:
    fakes = FakeServices()
    fakes.accounts.add_user(email=DEMO_VISITOR_EMAIL, password_hash=None, workspace=None)

    with pytest.raises(DemoUnavailableError):
        await open_demo(fakes)

    assert fakes.sessions.sessions == []


async def test_renews_a_demo_session_like_any_other(fakes: FakeServices) -> None:
    grant = await open_demo_session(
        command=DemoSessionCommand(client_ip=IP), services=fakes.services
    )
    fakes.clock.advance(timedelta(minutes=20))

    renewed = await refresh_session(refresh_token=grant.refresh_token, services=fakes.services)

    assert renewed.identity == grant.identity
    assert not renewed.persistent


async def test_closes_only_its_own_session_when_a_replaced_token_comes_back(
    fakes: FakeServices,
) -> None:
    reused = await open_demo(fakes)
    other_visitor = await open_demo(fakes, ip="198.51.100.4")
    renewed = await refresh_session(refresh_token=reused.refresh_token, services=fakes.services)
    fakes.clock.advance(timedelta(minutes=1))

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=reused.refresh_token, services=fakes.services)

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=renewed.refresh_token, services=fakes.services)
    kept = await refresh_session(refresh_token=other_visitor.refresh_token, services=fakes.services)
    assert kept.identity == other_visitor.identity


async def test_still_closes_every_session_of_another_account_on_a_reuse(
    fakes: FakeServices,
) -> None:
    camille = fakes.accounts.add_user(email="camille@maisonlumen.fr")
    demo = await open_demo(fakes)
    stolen = await log_in(
        command=LoginCommand(
            email=camille.email, password=PASSWORD, persistent=False, client_ip=None
        ),
        services=fakes.services,
    )
    other_device = await log_in(
        command=LoginCommand(
            email=camille.email, password=PASSWORD, persistent=True, client_ip=None
        ),
        services=fakes.services,
    )
    await refresh_session(refresh_token=stolen.refresh_token, services=fakes.services)

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=stolen.refresh_token, services=fakes.services)

    with pytest.raises(InvalidSessionError):
        await refresh_session(refresh_token=other_device.refresh_token, services=fakes.services)
    kept = await refresh_session(refresh_token=demo.refresh_token, services=fakes.services)
    assert kept.identity.email == DEMO_VISITOR_EMAIL
