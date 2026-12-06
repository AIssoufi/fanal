"""Tests of the Simulator, which publishes in place of the networks."""

import uuid
from datetime import timedelta

import pytest

from fanal.adapters.publishers.simulator import (
    SIMULATED_REFUSAL,
    SIMULATED_REFUSAL_WHILE_RETRYING,
    SimulatorPublisher,
)
from fanal.application.publishing.ports import PublishError, PublishRequest
from fanal.domain.social_accounts import Network

pytestmark = pytest.mark.anyio

KEY = uuid.UUID("7c1e0a52-0001-4b6d-8e2f-3a4b5c6d7e8f")
"""Idempotency key of the target of the tests."""


def request(*, key: uuid.UUID = KEY, network: Network = Network.X) -> PublishRequest:
    """Return a request of a post on one account."""
    return PublishRequest(
        idempotency_key=key,
        network=network,
        handle="@maisonlumen",
        body="Nos suspensions arrivent jeudi.",
        thread=(),
        media=(),
    )


class RecordingSleep:
    """Sleep that keeps the waits instead of waiting."""

    def __init__(self) -> None:
        self.waits: list[float] = []

    async def __call__(self, seconds: float) -> None:
        self.waits.append(seconds)


async def test_publishes_at_once_by_default() -> None:
    sleep = RecordingSleep()

    published = await SimulatorPublisher(sleep=sleep).publish(request())

    assert published.external_id.startswith("sim-x-")
    assert len(published.external_id) == len("sim-x-") + 16
    assert sleep.waits == []


async def test_answers_the_same_id_for_the_same_target() -> None:
    simulator = SimulatorPublisher()

    first = await simulator.publish(request())
    second = await simulator.publish(request())
    other = await simulator.publish(request(key=uuid.uuid4(), network=Network.LINKEDIN))

    assert first == second
    assert other.external_id.startswith("sim-linkedin-")
    assert other != first


async def test_waits_its_latency() -> None:
    sleep = RecordingSleep()

    await SimulatorPublisher(latency=timedelta(milliseconds=1500), sleep=sleep).publish(request())

    assert sleep.waits == [1.5]


@pytest.mark.parametrize(("rate", "draw"), [(0.25, 0.0), (0.25, 0.2499), (1.0, 0.9999), (1.0, 0.0)])
async def test_refuses_the_draws_below_its_failure_rate(rate: float, draw: float) -> None:
    simulator = SimulatorPublisher(failure_rate=rate, draw=lambda: draw)

    with pytest.raises(PublishError) as refused:
        await simulator.publish(request())
    assert str(refused.value) == SIMULATED_REFUSAL
    assert refused.value.answer_for(is_final=False) == SIMULATED_REFUSAL_WHILE_RETRYING
    assert refused.value.answer_for(is_final=True) == SIMULATED_REFUSAL


@pytest.mark.parametrize(("rate", "draw"), [(0.25, 0.25), (0.25, 0.9), (0.0, 0.0)])
async def test_publishes_the_other_draws(rate: float, draw: float) -> None:
    simulator = SimulatorPublisher(failure_rate=rate, draw=lambda: draw)

    assert (await simulator.publish(request())).external_id.startswith("sim-x-")
