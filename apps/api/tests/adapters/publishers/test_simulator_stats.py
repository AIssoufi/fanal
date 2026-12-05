"""Tests of the figures of the Simulator."""

from datetime import UTC, date, datetime

import pytest

from fanal.adapters.publishers.simulator import SimulatorPublisher
from fanal.adapters.publishers.simulator_stats import (
    DAY_SPREAD,
    FIRST_DAY_IMPRESSIONS,
    INTERACTION_RATES,
    POST_SPREAD,
    RATE_SPREAD,
    draw,
    simulated_figures,
)
from fanal.application.stats.ports import StatsRequest
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures

pytestmark = pytest.mark.anyio

POST = "sim-facebook-0123456789abcdef"
"""Id of a post of the Simulator."""


@pytest.mark.parametrize("spread", [POST_SPREAD, DAY_SPREAD, RATE_SPREAD, (0.0, 1.0)])
def test_draws_in_the_range_always_the_same_for_a_key(spread: tuple[float, float]) -> None:
    values = [draw(f"{POST}:{index}", spread) for index in range(200)]

    assert all(spread[0] <= value < spread[1] for value in values)
    assert values == [draw(f"{POST}:{index}", spread) for index in range(200)]
    assert len(set(values)) > 190


def test_gives_the_same_figures_for_the_same_post_and_day() -> None:
    first = simulated_figures(external_id=POST, network=Network.FACEBOOK, age_days=3)

    assert simulated_figures(external_id=POST, network=Network.FACEBOOK, age_days=3) == first
    assert simulated_figures(external_id="other", network=Network.FACEBOOK, age_days=3) != first


@pytest.mark.parametrize("network", list(Network))
def test_reaches_the_audience_of_the_network_on_the_first_day(network: Network) -> None:
    figures = [
        simulated_figures(external_id=f"post-{index}", network=network, age_days=0)
        for index in range(50)
    ]
    reach = FIRST_DAY_IMPRESSIONS[network]

    for figure in figures:
        assert reach * POST_SPREAD[0] * DAY_SPREAD[0] - 1 <= figure.impressions
        assert figure.impressions <= reach * POST_SPREAD[1] * DAY_SPREAD[1] + 1
        rate = figure.interactions / figure.impressions
        low = INTERACTION_RATES[network] * RATE_SPREAD[0]
        high = INTERACTION_RATES[network] * RATE_SPREAD[1]
        assert low - 1 / figure.impressions <= rate <= high + 1 / figure.impressions


def test_gives_each_post_its_own_reach() -> None:
    impressions = [
        simulated_figures(external_id=f"post-{index}", network=Network.YOUTUBE, age_days=0)
        for index in range(50)
    ]
    counts = [figures.impressions for figures in impressions]

    assert max(counts) / min(counts) > DAY_SPREAD[1] / DAY_SPREAD[0] + 0.1


def test_gives_each_post_its_own_interaction_rate() -> None:
    rates = [
        figures.interactions / figures.impressions
        for figures in (
            simulated_figures(external_id=f"post-{index}", network=Network.YOUTUBE, age_days=0)
            for index in range(50)
        )
    ]

    assert max(rates) / min(rates) > 1.25


def test_moves_the_readers_of_each_day_a_little() -> None:
    moved = [
        index
        for index in range(50)
        if abs(
            simulated_figures(
                external_id=f"post-{index}", network=Network.YOUTUBE, age_days=0
            ).impressions
            - 2
            * simulated_figures(
                external_id=f"post-{index}", network=Network.YOUTUBE, age_days=2
            ).impressions
        )
        > 4
    ]

    assert len(moved) > 25


def test_reaches_fewer_readers_day_after_day() -> None:
    impressions = [
        simulated_figures(external_id=POST, network=Network.LINKEDIN, age_days=age).impressions
        for age in (0, 2, 4, 8, 16, 40)
    ]

    assert impressions == sorted(impressions, reverse=True)
    assert impressions[-1] == 0
    assert impressions[1] < impressions[0] * 0.5 * DAY_SPREAD[1] / DAY_SPREAD[0] + 1


@pytest.mark.parametrize("age_days", [-1, -30])
def test_counts_nothing_before_the_publication(age_days: int) -> None:
    figures = simulated_figures(external_id=POST, network=Network.X, age_days=age_days)

    assert figures == DailyFigures(impressions=0, interactions=0)


async def test_fetches_the_figures_of_a_day_after_the_publication() -> None:
    simulator = SimulatorPublisher()
    request = StatsRequest(
        external_id=POST,
        network=Network.TIKTOK,
        published_at=datetime(2026, 12, 1, 22, 0, tzinfo=UTC),
        day=date(2026, 12, 3),
    )

    figures = await simulator.fetch_stats(request)

    assert figures == simulated_figures(external_id=POST, network=Network.TIKTOK, age_days=2)
    assert await simulator.fetch_stats(request) == figures


async def test_fetches_nothing_for_a_day_before_the_publication() -> None:
    request = StatsRequest(
        external_id=POST,
        network=Network.YOUTUBE,
        published_at=datetime(2026, 12, 3, 9, 0, tzinfo=UTC),
        day=date(2026, 12, 2),
    )

    assert await SimulatorPublisher().fetch_stats(request) == DailyFigures(0, 0)
