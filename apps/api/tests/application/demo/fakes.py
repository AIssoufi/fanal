"""Doubles of the reset of the demo."""

import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime

from fanal.application.demo.ports import DemoServices, DemoSummary
from tests.application.auth.fakes import CountingUnitOfWork, FixedClock

NIGHT = datetime(2026, 12, 5, 2, 0, tzinfo=UTC)
"""Time of the nightly reset of the tests."""

SUMMARY = DemoSummary(workspace_id=uuid.UUID(int=7), members=4, accounts=5, posts=30)
"""What the demo of the doubles holds once replaced."""


@dataclass
class RecordingDemo:
    """Demo workspace that keeps the times it was replaced at, or fails with `error`."""

    replaced_at: list[datetime] = field(default_factory=list)
    error: Exception | None = None

    async def replace(self, *, now: datetime) -> DemoSummary:
        if self.error is not None:
            raise self.error
        self.replaced_at.append(now)
        return SUMMARY


@dataclass
class FailingUnitOfWork(CountingUnitOfWork):
    """Unit of work whose commit fails."""

    async def commit(self) -> None:
        raise ConnectionError("The database went away.")


@dataclass
class CountingHeartbeat:
    """Heartbeat that keeps, for each beat, how many commits came before it."""

    unit_of_work: CountingUnitOfWork
    commits_before: list[int] = field(default_factory=list)

    async def beat(self) -> None:
        self.commits_before.append(self.unit_of_work.commits)


@dataclass
class DemoDoubles:
    """Doubles of a test of the reset, at `NIGHT`."""

    demo: RecordingDemo = field(default_factory=RecordingDemo)
    clock: FixedClock = field(default_factory=lambda: FixedClock(current=NIGHT))
    unit_of_work: CountingUnitOfWork = field(default_factory=CountingUnitOfWork)
    heartbeat: CountingHeartbeat = field(init=False)

    def __post_init__(self) -> None:
        self.heartbeat = CountingHeartbeat(unit_of_work=self.unit_of_work)

    @property
    def services(self) -> DemoServices:
        """Services of the reset on these doubles."""
        return DemoServices(
            demo=self.demo,
            clock=self.clock,
            unit_of_work=self.unit_of_work,
            heartbeat=self.heartbeat,
        )
