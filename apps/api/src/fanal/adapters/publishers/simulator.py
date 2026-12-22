"""Simulator: publishes on every network without calling any, the connector of the demo."""

import secrets
import uuid
from collections.abc import Awaitable, Callable
from datetime import timedelta

import anyio

from fanal.adapters.publishers.simulator_stats import simulated_figures
from fanal.application.publishing.ports import PublishedPost, PublishError, PublishRequest
from fanal.application.stats.ports import StatsRequest
from fanal.domain.stats import DailyFigures, age_in_days

SIMULATOR_NAMESPACE = uuid.UUID("5f0c7a2e-3b1d-4e8a-9c6f-2d4b8e1a7c30")
"""Namespace of the ids of the posts of the Simulator, derived from the idempotency keys."""

EXTERNAL_ID_LENGTH = 16
"""Hexadecimal digits of the id of a post of the Simulator, after its prefix."""

SYSTEM_RANDOM = secrets.SystemRandom()
"""Source of the draws of the Simulator, which decide the refused tries."""

SIMULATED_REFUSAL = "Refus simulé\u00a0: le réseau n’a pas accepté la publication."
"""Answer of the Simulator to a try that it refuses, which the failure screen shows after the
last try (decisions of 6 December, « Éditeur »)."""

SIMULATED_REFUSAL_WHILE_RETRYING = f"{SIMULATED_REFUSAL} Fanal réessaie."
"""That answer while the job tries again: « Fanal réessaie. » would be wrong after the last try."""


class SimulatorPublisher:
    """Publishes a post after a wait, or refuses a share of the tries, as the settings say.

    The id of each post derives from its idempotency key: the same target always gets the same
    id, as a network that already took a post answers it again instead of publishing it twice.
    """

    def __init__(
        self,
        *,
        latency: timedelta = timedelta(0),
        failure_rate: float = 0.0,
        draw: Callable[[], float] = SYSTEM_RANDOM.random,
        sleep: Callable[[float], Awaitable[None]] = anyio.sleep,
    ) -> None:
        """Set how the Simulator behaves.

        Args:
            latency: Time that each try takes.
            failure_rate: Share of the tries refused, from 0 to 1.
            draw: Draws a number from 0 included to 1 excluded; a try is refused when the number
                is below `failure_rate`.
            sleep: Waits a number of seconds.
        """
        self._latency = latency
        self._failure_rate = failure_rate
        self._draw = draw
        self._sleep = sleep

    async def publish(self, request: PublishRequest) -> PublishedPost:
        """Wait the latency, then publish the post, or refuse it.

        Raises:
            PublishError: For the share of the tries that the settings refuse.
        """
        if self._latency > timedelta(0):
            await self._sleep(self._latency.total_seconds())
        if self._draw() < self._failure_rate:
            raise PublishError(
                SIMULATED_REFUSAL, answer_while_retrying=SIMULATED_REFUSAL_WHILE_RETRYING
            )
        digest = uuid.uuid5(SIMULATOR_NAMESPACE, str(request.idempotency_key)).hex
        return PublishedPost(external_id=f"sim-{request.network}-{digest[:EXTERNAL_ID_LENGTH]}")

    async def fetch_stats(self, request: StatsRequest) -> DailyFigures:
        """Return the figures of a published post on one day, at once: the same ones at each
        call, none before its publication."""
        age = age_in_days(published_at=request.published_at, day=request.day)
        return simulated_figures(
            external_id=request.external_id, network=request.network, age_days=age
        )
