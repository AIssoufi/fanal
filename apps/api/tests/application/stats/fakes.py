"""Doubles of the collection of the statistics."""

import uuid
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import UTC, date, datetime, timedelta

from fanal.application.stats.ports import (
    DailyStats,
    Publication,
    PublishedTarget,
    StatsError,
    StatsReadServices,
    StatsRequest,
    StatsServices,
)
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures, TargetDay
from tests.application.auth.fakes import CountingUnitOfWork, FakeServices, FixedClock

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


@dataclass
class InMemoryStatsReader:
    """Accounts, published posts and figures of the workspaces, kept in memory."""

    networks: dict[uuid.UUID, list[Network]] = field(default_factory=dict)
    publications: dict[uuid.UUID, list[Publication]] = field(default_factory=dict)
    target_days: dict[uuid.UUID, list[TargetDay]] = field(default_factory=dict)

    def publish(
        self,
        workspace_id: uuid.UUID,
        *,
        network: Network,
        published_at: datetime,
        title: str | None = None,
        figures: dict[date, DailyFigures] | None = None,
    ) -> Publication:
        """Add a post published on an account of a network, with its figures by day."""
        publication = Publication(
            target_id=uuid.uuid4(),
            post_id=uuid.uuid4(),
            network=network,
            published_at=published_at,
            title=title,
            body=f"Texte de {title}",
        )
        self.publications.setdefault(workspace_id, []).append(publication)
        self.target_days.setdefault(workspace_id, []).extend(
            TargetDay(target_id=publication.target_id, network=network, day=day, figures=value)
            for day, value in (figures or {}).items()
        )
        return publication

    async def list_account_networks(self, workspace_id: uuid.UUID) -> list[Network]:
        return list(self.networks.get(workspace_id, []))

    async def list_target_days(
        self, *, workspace_id: uuid.UUID, start: date, end: date
    ) -> list[TargetDay]:
        return [
            target_day
            for target_day in self.target_days.get(workspace_id, [])
            if start <= target_day.day <= end
        ]

    async def list_publications(
        self, *, workspace_id: uuid.UUID, since: datetime, until: datetime
    ) -> list[Publication]:
        return [
            publication
            for publication in self.publications.get(workspace_id, [])
            if since <= publication.published_at < until
        ]

    async def find_publications(
        self, *, workspace_id: uuid.UUID, target_ids: Sequence[uuid.UUID]
    ) -> list[Publication]:
        return [
            publication
            for publication in self.publications.get(workspace_id, [])
            if publication.target_id in target_ids
        ]


@dataclass
class StatsReadDoubles:
    """Doubles of a test of the reading of the statistics, at the time of the authentication
    doubles: December 3, 2026 at 9 a.m. in UTC."""

    auth: FakeServices = field(default_factory=FakeServices)
    stats: InMemoryStatsReader = field(default_factory=InMemoryStatsReader)

    @property
    def services(self) -> StatsReadServices:
        """Services of the reading on these doubles."""
        return StatsReadServices(
            stats=self.stats, members=self.auth.accounts, clock=self.auth.clock
        )
