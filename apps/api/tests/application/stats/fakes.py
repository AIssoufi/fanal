"""Doubles of the collection of the statistics."""

import uuid
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta

from fanal.application.stats.ports import (
    DailyStats,
    PublishedTarget,
    StatsError,
    StatsRequest,
    StatsServices,
)
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures
from tests.application.auth.fakes import CountingUnitOfWork, FixedClock

NOW = datetime(2026, 12, 5, 6, 0, tzinfo=UTC)
"""Time of the daily run of the tests: the day before is December 4."""

YESTERDAY = date(2026, 12, 4)
"""Day that a run at `NOW` collects."""


@dataclass
class InMemoryStats:
    """Published targets and their figures, kept in memory, by target and day."""

    targets: list[PublishedTarget] = field(default_factory=list)
    saved: dict[tuple[uuid.UUID, date], DailyStats] = field(default_factory=dict)
    windows: list[tuple[datetime, datetime]] = field(default_factory=list)

    def add_target(
        self,
        *,
        published_at: datetime,
        network: Network = Network.FACEBOOK,
        workspace_id: uuid.UUID | None = None,
    ) -> PublishedTarget:
        """Add a target published at a time, on a network."""
        target_id = uuid.uuid4()
        target = PublishedTarget(
            id=target_id,
            workspace_id=workspace_id or uuid.uuid4(),
            network=network,
            external_id=f"sim-{network.value}-{target_id.hex[:16]}",
            published_at=published_at,
        )
        self.targets.append(target)
        return target

    async def list_published_targets(
        self, *, since: datetime, until: datetime
    ) -> list[PublishedTarget]:
        self.windows.append((since, until))
        found = [target for target in self.targets if since <= target.published_at < until]
        return sorted(found, key=lambda target: target.published_at)

    async def save_daily_stats(self, rows: Sequence[DailyStats]) -> None:
        for row in rows:
            self.saved[(row.target_id, row.day)] = row


@dataclass
class RecordingSource:
    """Gives figures that tell the request apart, and fails for the ids it is told."""

    requests: list[StatsRequest] = field(default_factory=list)
    failing: set[str] = field(default_factory=set)

    async def fetch_stats(self, request: StatsRequest) -> DailyFigures:
        self.requests.append(request)
        if request.external_id in self.failing:
            raise StatsError(request.external_id)
        age = (request.day - request.published_at.date()).days
        return DailyFigures(impressions=100 * (age + 1), interactions=age + 1)


@dataclass
class StatsDoubles:
    """Doubles of a test of the collection, at `NOW`."""

    stats: InMemoryStats = field(default_factory=InMemoryStats)
    source: RecordingSource = field(default_factory=RecordingSource)
    clock: FixedClock = field(default_factory=lambda: FixedClock(current=NOW))
    unit_of_work: CountingUnitOfWork = field(default_factory=CountingUnitOfWork)

    @property
    def services(self) -> StatsServices:
        """Services of the collection on these doubles."""
        return StatsServices(
            stats=self.stats, source=self.source, clock=self.clock, unit_of_work=self.unit_of_work
        )

    def published_days_ago(
        self, days: float, *, network: Network = Network.FACEBOOK
    ) -> PublishedTarget:
        """Add a target published `days` before `NOW`."""
        return self.stats.add_target(published_at=NOW - timedelta(days=days), network=network)
