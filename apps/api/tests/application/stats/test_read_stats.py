"""Tests of the reading of the statistics, on in-memory doubles."""

import uuid
from datetime import UTC, date, datetime

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.stats.read_stats import ChartBar, StatsReport, read_stats
from fanal.domain.social_accounts import Network
from fanal.domain.stats import (
    DailyFigures,
    DayRange,
    Granularity,
    NetworkFigures,
    StatsPeriod,
    TargetDay,
)
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeUser
from tests.application.posts.fakes import caller_of, workspace_of
from tests.application.stats.fakes import StatsReadDoubles

pytestmark = pytest.mark.anyio

LAST_DAY = date(2026, 12, 2)
"""Last day collected at the time of the doubles, December 3 at 9 a.m. in UTC."""


@pytest.fixture
def doubles() -> StatsReadDoubles:
    """Doubles without any account nor post."""
    return StatsReadDoubles()


@pytest.fixture
def camille(doubles: StatsReadDoubles) -> FakeUser:
    """Camille Roux, admin of Maison Lumen, whose workspace has a Facebook page and an X
    account."""
    user = doubles.auth.accounts.add_user(email="camille@maisonlumen.fr")
    doubles.stats.networks[workspace_of(user)] = [Network.X, Network.FACEBOOK]
    return user


async def test_reads_an_empty_week(doubles: StatsReadDoubles, camille: FakeUser) -> None:
    report = await read_stats(
        caller=caller_of(camille), period=StatsPeriod.WEEK, services=doubles.services
    )

    assert report == StatsReport(
        period=StatsPeriod.WEEK,
        days=DayRange(start=date(2026, 11, 26), end=LAST_DAY),
        granularity=Granularity.DAY,
        posts=0,
        accounts=2,
        figures=DailyFigures(0, 0),
        chart=[
            ChartBar(days=DayRange(date(2026, 11, day), date(2026, 11, day)), interactions=0)
            for day in range(26, 31)
        ]
        + [
            ChartBar(days=DayRange(date(2026, 12, day), date(2026, 12, day)), interactions=0)
            for day in (1, 2)
        ],
        top_posts=[],
        networks=[
            NetworkFigures(network=Network.FACEBOOK, posts=0, figures=DailyFigures(0, 0)),
            NetworkFigures(network=Network.X, posts=0, figures=DailyFigures(0, 0)),
        ],
    )


async def test_adds_up_the_posts_and_figures_of_the_period(
    doubles: StatsReadDoubles, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    old = doubles.stats.publish(
        workspace_id,
        network=Network.FACEBOOK,
        published_at=datetime(2026, 10, 1, 9, 0, tzinfo=UTC),
        title="Ancienne",
        figures={date(2026, 11, 30): DailyFigures(40, 2), date(2026, 11, 2): DailyFigures(900, 90)},
    )
    first = doubles.stats.publish(
        workspace_id,
        network=Network.X,
        published_at=datetime(2026, 11, 3, 0, 0, tzinfo=UTC),
        title="Première du mois",
        figures={date(2026, 11, 3): DailyFigures(200, 8)},
    )
    last = doubles.stats.publish(
        workspace_id,
        network=Network.TIKTOK,
        published_at=datetime(2026, 12, 2, 23, 59, tzinfo=UTC),
        title="Dernière",
        figures={LAST_DAY: DailyFigures(300, 20)},
    )
    doubles.stats.publish(
        workspace_id, network=Network.X, published_at=datetime(2026, 12, 3, 0, 0, tzinfo=UTC)
    )

    report = await read_stats(
        caller=caller_of(camille), period=StatsPeriod.MONTH, services=doubles.services
    )

    assert report.days == DayRange(start=date(2026, 11, 3), end=LAST_DAY)
    assert report.granularity is Granularity.WEEK
    assert report.posts == 2
    assert report.figures == DailyFigures(impressions=540, interactions=30)
    assert [bar.interactions for bar in report.chart] == [8, 0, 0, 0, 22]
    assert [bar.days for bar in report.chart][-1] == DayRange(date(2026, 11, 30), LAST_DAY)
    assert [(top.publication, top.interactions) for top in report.top_posts] == [
        (last, 20),
        (first, 8),
        (old, 2),
    ]
    assert report.networks == [
        NetworkFigures(network=Network.FACEBOOK, posts=0, figures=DailyFigures(40, 2)),
        NetworkFigures(network=Network.TIKTOK, posts=1, figures=DailyFigures(300, 20)),
        NetworkFigures(network=Network.X, posts=1, figures=DailyFigures(200, 8)),
    ]


async def test_cuts_three_months_into_weeks(doubles: StatsReadDoubles, camille: FakeUser) -> None:
    report = await read_stats(
        caller=caller_of(camille), period=StatsPeriod.QUARTER, services=doubles.services
    )

    assert report.days == DayRange(start=date(2026, 9, 4), end=LAST_DAY)
    assert len(report.chart) == 14
    assert report.chart[0].days == DayRange(date(2026, 9, 4), date(2026, 9, 6))


async def test_keeps_the_three_posts_with_the_most_interactions(
    doubles: StatsReadDoubles, camille: FakeUser
) -> None:
    for interactions in (5, 9, 1, 7):
        doubles.stats.publish(
            workspace_of(camille),
            network=Network.X,
            published_at=datetime(2026, 12, 1, 9, 0, tzinfo=UTC),
            title=str(interactions),
            figures={LAST_DAY: DailyFigures(100, interactions)},
        )

    report = await read_stats(
        caller=caller_of(camille), period=StatsPeriod.WEEK, services=doubles.services
    )

    assert [top.publication.title for top in report.top_posts] == ["9", "7", "5"]


async def test_leaves_out_of_the_top_a_post_that_is_no_longer_found(
    doubles: StatsReadDoubles, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    kept = doubles.stats.publish(
        workspace_id,
        network=Network.X,
        published_at=datetime(2026, 12, 1, 9, 0, tzinfo=UTC),
        figures={LAST_DAY: DailyFigures(100, 4)},
    )
    doubles.stats.target_days[workspace_id].append(
        TargetDay(
            target_id=uuid.uuid4(),
            network=Network.X,
            day=LAST_DAY,
            figures=DailyFigures(900, 90),
        )
    )

    report = await read_stats(
        caller=caller_of(camille), period=StatsPeriod.WEEK, services=doubles.services
    )

    assert [top.publication for top in report.top_posts] == [kept]
    assert report.figures == DailyFigures(1000, 94)


async def test_a_viewer_reads_the_statistics_of_the_workspace(
    doubles: StatsReadDoubles, camille: FakeUser
) -> None:
    doubles.stats.publish(
        workspace_of(camille),
        network=Network.X,
        published_at=datetime(2026, 12, 1, 9, 0, tzinfo=UTC),
        figures={LAST_DAY: DailyFigures(100, 4)},
    )
    viewer = doubles.auth.accounts.add_user(email="paul@maisonlumen.fr", workspace=None)
    viewer.workspaces.append((workspace_of(camille), "Maison Lumen", Role.VIEWER))

    report = await read_stats(
        caller=caller_of(viewer), period=StatsPeriod.WEEK, services=doubles.services
    )

    assert (report.posts, report.figures) == (1, DailyFigures(100, 4))


async def test_keeps_the_figures_of_another_workspace_out(
    doubles: StatsReadDoubles, camille: FakeUser
) -> None:
    ines = doubles.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    doubles.stats.publish(
        workspace_of(ines),
        network=Network.X,
        published_at=datetime(2026, 12, 1, 9, 0, tzinfo=UTC),
        figures={LAST_DAY: DailyFigures(100, 4)},
    )

    report = await read_stats(
        caller=caller_of(camille), period=StatsPeriod.WEEK, services=doubles.services
    )

    assert (report.posts, report.figures, report.top_posts) == (0, DailyFigures(0, 0), [])


async def test_refuses_a_caller_without_workspace(doubles: StatsReadDoubles) -> None:
    alone = doubles.auth.accounts.add_user(email="sam@example.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await read_stats(
            caller=caller_of(alone), period=StatsPeriod.WEEK, services=doubles.services
        )


async def test_refuses_a_token_of_a_removed_account(doubles: StatsReadDoubles) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await read_stats(caller=caller, period=StatsPeriod.WEEK, services=doubles.services)
