"""What the statistics need from the outside, as interfaces, and the records they exchange."""

import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from datetime import date, datetime
from typing import Protocol

from fanal.application.auth.ports import Clock, UnitOfWork
from fanal.application.members import MemberDirectory
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures, TargetDay


@dataclass(frozen=True)
class StatsRequest:
    """The figures of one day that a network gives for one of its posts."""

    external_id: str
    """Id of the post on the network."""
    network: Network
    published_at: datetime
    day: date


class StatsError(Exception):
    """A network did not give the figures of a post: the next daily run asks again."""


class StatsSource(Protocol):
    """Connector of the networks, which counts the readers of their posts: the Simulator, which
    plays every network."""

    async def fetch_stats(self, request: StatsRequest) -> DailyFigures:
        """Return the figures of a post on one day.

        Raises:
            StatsError: When the network does not give them.
        """
        ...


@dataclass(frozen=True)
class PublishedTarget:
    """A post published on one account, whose figures the daily task collects."""

    id: uuid.UUID
    workspace_id: uuid.UUID
    network: Network
    external_id: str
    published_at: datetime


@dataclass(frozen=True)
class DailyStats:
    """The figures of one published target on one day."""

    target_id: uuid.UUID
    workspace_id: uuid.UUID
    day: date
    figures: DailyFigures


class StatsRepository(Protocol):
    """Published targets and their daily figures, in every workspace."""

    async def list_published_targets(
        self, *, since: datetime, until: datetime
    ) -> list[PublishedTarget]:
        """Return the published targets with an id on their network, published from `since`
        included to `until` excluded, the oldest first."""
        ...

    async def save_daily_stats(self, rows: Sequence[DailyStats]) -> None:
        """Keep the figures of each target on its day, replacing those already kept."""
        ...


@dataclass(frozen=True)
class StatsServices:
    """Everything that the collection of the figures depends on."""

    stats: StatsRepository
    source: StatsSource
    clock: Clock
    unit_of_work: UnitOfWork


@dataclass(frozen=True)
class Publication:
    """A post published on one account of a workspace, as the Stats screen names it."""

    target_id: uuid.UUID
    post_id: uuid.UUID
    network: Network
    published_at: datetime
    title: str | None
    body: str


class StatsReader(Protocol):
    """Figures and published posts of one workspace."""

    async def list_account_networks(self, workspace_id: uuid.UUID) -> list[Network]:
        """Return the network of each account of the workspace, the disconnected ones left out."""
        ...

    async def list_target_days(
        self, *, workspace_id: uuid.UUID, start: date, end: date
    ) -> list[TargetDay]:
        """Return the figures of the targets of the workspace on each day from `start` to `end`,
        both included."""
        ...

    async def list_publications(
        self, *, workspace_id: uuid.UUID, since: datetime, until: datetime
    ) -> list[Publication]:
        """Return the targets of the workspace published from `since` included to `until`
        excluded."""
        ...

    async def find_publications(
        self, *, workspace_id: uuid.UUID, target_ids: Sequence[uuid.UUID]
    ) -> list[Publication]:
        """Return the published targets of the workspace among these ids, in any order."""
        ...


@dataclass(frozen=True)
class StatsReadServices:
    """Everything that reading the statistics depends on."""

    stats: StatsReader
    members: MemberDirectory
    clock: Clock
