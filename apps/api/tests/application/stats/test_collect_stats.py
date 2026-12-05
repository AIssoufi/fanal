"""Tests of the daily collection of the figures, on in-memory doubles."""

from datetime import UTC, date, datetime

import pytest

from fanal.application.stats.collect_stats import CollectReport, collect_daily_stats
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures
from tests.application.stats.fakes import YESTERDAY, StatsDoubles

pytestmark = pytest.mark.anyio


@pytest.fixture
def doubles() -> StatsDoubles:
    """Doubles without any published target."""
    return StatsDoubles()


async def test_collects_the_day_before_for_each_published_target(doubles: StatsDoubles) -> None:
    older = doubles.published_days_ago(3.5, network=Network.LINKEDIN)
    recent = doubles.published_days_ago(1)

    report = await collect_daily_stats(services=doubles.services)

    assert report == CollectReport(day=YESTERDAY, collected=2, failed=0)
    assert [request.external_id for request in doubles.source.requests] == [
        older.external_id,
        recent.external_id,
    ]
    assert {request.day for request in doubles.source.requests} == {YESTERDAY}
    assert doubles.source.requests[0].network is Network.LINKEDIN
    saved = doubles.stats.saved[(older.id, YESTERDAY)]
    assert (saved.workspace_id, saved.figures) == (older.workspace_id, DailyFigures(400, 4))
    assert doubles.unit_of_work.commits == 1


async def test_asks_for_the_targets_of_the_90_days_up_to_the_day(doubles: StatsDoubles) -> None:
    await collect_daily_stats(services=doubles.services, day=date(2026, 12, 4))

    assert doubles.stats.windows == [
        (datetime(2026, 9, 6, tzinfo=UTC), datetime(2026, 12, 5, tzinfo=UTC))
    ]


async def test_leaves_out_the_targets_out_of_the_window(doubles: StatsDoubles) -> None:
    doubles.published_days_ago(0.1)
    doubles.published_days_ago(91)
    kept = doubles.published_days_ago(89)

    report = await collect_daily_stats(services=doubles.services)

    assert report.collected == 1
    assert list(doubles.stats.saved) == [(kept.id, YESTERDAY)]


async def test_collects_the_day_asked(doubles: StatsDoubles) -> None:
    target = doubles.published_days_ago(4)

    report = await collect_daily_stats(services=doubles.services, day=date(2026, 12, 2))

    assert report.day == date(2026, 12, 2)
    assert doubles.stats.saved[(target.id, date(2026, 12, 2))].figures == DailyFigures(200, 2)


async def test_replaces_the_figures_of_an_earlier_run(doubles: StatsDoubles) -> None:
    target = doubles.published_days_ago(2)
    await collect_daily_stats(services=doubles.services)

    await collect_daily_stats(services=doubles.services)

    assert len(doubles.stats.saved) == 1
    assert doubles.stats.saved[(target.id, YESTERDAY)].figures == DailyFigures(200, 2)
    assert doubles.unit_of_work.commits == 2


async def test_keeps_the_others_when_a_network_gives_nothing(doubles: StatsDoubles) -> None:
    missing = doubles.published_days_ago(2)
    kept = doubles.published_days_ago(1)
    doubles.source.failing.add(missing.external_id)

    report = await collect_daily_stats(services=doubles.services)

    assert report == CollectReport(day=YESTERDAY, collected=1, failed=1)
    assert list(doubles.stats.saved) == [(kept.id, YESTERDAY)]
    assert doubles.unit_of_work.commits == 1


async def test_commits_an_empty_run(doubles: StatsDoubles) -> None:
    report = await collect_daily_stats(services=doubles.services)

    assert report == CollectReport(day=YESTERDAY, collected=0, failed=0)
    assert doubles.stats.saved == {}
    assert doubles.unit_of_work.commits == 1
