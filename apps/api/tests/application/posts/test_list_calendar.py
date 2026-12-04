"""Tests of the calendar of a workspace, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import NoWorkspaceError
from fanal.application.posts.errors import InvalidPeriodError, PeriodIssue
from fanal.application.posts.list_calendar import CALENDAR_MAX_SPAN, check_period, list_calendar
from fanal.application.posts.ports import Period
from fanal.domain.posts import PostStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, titles, workspace_of

pytestmark = pytest.mark.anyio

WEEK = Period(start=START, end=START + timedelta(days=7))
"""Period of the tests: the week from the start of the doubles."""

ANY_NETWORK: frozenset[Network] = frozenset()
"""Networks of a calendar that keeps every network."""


async def test_lists_the_posts_of_the_period_the_earliest_first(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    for title, offset in (
        ("Jeudi", timedelta(days=2)),
        ("Début", timedelta(0)),
        ("Juste avant la fin", timedelta(days=7) - timedelta(microseconds=1)),
        ("Fin", timedelta(days=7)),
        ("Veille", -timedelta(microseconds=1)),
    ):
        fakes.posts.add_post(
            workspace_id=workspace_id,
            title=title,
            scheduled_at=START + offset,
            updated_at=START,
        )
    fakes.posts.add_post(workspace_id=workspace_id, title="Sans date", updated_at=START)

    posts = await list_calendar(
        caller=caller_of(camille), period=WEEK, networks=ANY_NETWORK, services=fakes.services
    )

    assert titles(posts) == ["Début", "Jeudi", "Juste avant la fin"]


async def test_keeps_every_status(fakes: FakePostServices, camille: FakeUser) -> None:
    for status in PostStatus:
        fakes.posts.add_post(
            workspace_id=workspace_of(camille),
            title=status.value,
            status=status,
            scheduled_at=START,
            updated_at=START,
        )

    posts = await list_calendar(
        caller=caller_of(camille), period=WEEK, networks=ANY_NETWORK, services=fakes.services
    )

    assert set(titles(posts)) == {status.value for status in PostStatus}


async def test_keeps_the_posts_of_one_of_the_networks(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    accounts = {
        network: fakes.posts.add_account(workspace_id=workspace_id, network=network)
        for network in (Network.FACEBOOK, Network.LINKEDIN, Network.X)
    }
    for title, networks in (
        ("Facebook et X", (Network.FACEBOOK, Network.X)),
        ("LinkedIn", (Network.LINKEDIN,)),
        ("X", (Network.X,)),
        ("Aucun compte", ()),
    ):
        fakes.posts.add_post(
            workspace_id=workspace_id,
            title=title,
            scheduled_at=START,
            accounts=[accounts[network] for network in networks],
            updated_at=START,
        )

    posts = await list_calendar(
        caller=caller_of(camille),
        period=WEEK,
        networks=frozenset({Network.FACEBOOK, Network.LINKEDIN}),
        services=fakes.services,
    )

    assert set(titles(posts)) == {"Facebook et X", "LinkedIn"}


async def test_never_lists_the_posts_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    fakes.posts.add_post(
        workspace_id=workspace_of(other), title="Autre", scheduled_at=START, updated_at=START
    )

    posts = await list_calendar(
        caller=caller_of(camille), period=WEEK, networks=ANY_NETWORK, services=fakes.services
    )

    assert posts == []


async def test_a_viewer_reads_the_calendar(fakes: FakePostServices, camille: FakeUser) -> None:
    lea = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )
    fakes.posts.add_post(
        workspace_id=workspace_of(camille), title="Nôtre", scheduled_at=START, updated_at=START
    )

    posts = await list_calendar(
        caller=caller_of(lea), period=WEEK, networks=ANY_NETWORK, services=fakes.services
    )

    assert titles(posts) == ["Nôtre"]


@pytest.mark.parametrize(
    ("span", "issue"),
    [
        (timedelta(0), PeriodIssue.ORDER),
        (-timedelta(days=1), PeriodIssue.ORDER),
        (CALENDAR_MAX_SPAN + timedelta(microseconds=1), PeriodIssue.TOO_LONG),
    ],
)
async def test_refuses_a_period_that_ends_too_early_or_too_late(
    fakes: FakePostServices, camille: FakeUser, span: timedelta, issue: PeriodIssue
) -> None:
    with pytest.raises(InvalidPeriodError) as refused:
        await list_calendar(
            caller=caller_of(camille),
            period=Period(start=START, end=START + span),
            networks=ANY_NETWORK,
            services=fakes.services,
        )

    assert refused.value.issue is issue


@pytest.mark.parametrize("span", [timedelta(microseconds=1), CALENDAR_MAX_SPAN])
def test_accepts_a_period_from_an_instant_to_62_days(span: timedelta) -> None:
    check_period(Period(start=START, end=START + span))


async def test_checks_the_period_before_the_member(fakes: FakePostServices) -> None:
    stranger = fakes.auth.accounts.add_user(email="paul@maisonlumen.fr", workspace=None)

    with pytest.raises(InvalidPeriodError):
        await list_calendar(
            caller=caller_of(stranger),
            period=Period(start=START, end=START),
            networks=ANY_NETWORK,
            services=fakes.services,
        )
    with pytest.raises(NoWorkspaceError):
        await list_calendar(
            caller=caller_of(stranger), period=WEEK, networks=ANY_NETWORK, services=fakes.services
        )
