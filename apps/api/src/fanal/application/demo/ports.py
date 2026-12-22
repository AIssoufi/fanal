"""Ports of the demo: the workspace that the nightly reset replaces."""

import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Protocol

from fanal.application.auth.ports import Clock, UnitOfWork


@dataclass(frozen=True, slots=True)
class DemoSummary:
    """What a new demo workspace holds."""

    workspace_id: uuid.UUID
    members: int
    accounts: int
    posts: int


class DemoWorkspace(Protocol):
    """The demo workspace, which its catalog writes again."""

    async def replace(self, *, now: datetime) -> DemoSummary:
        """Replace the demo workspace with a new one dated from `now`, in the transaction of the
        caller, which commits it."""
        ...


class Heartbeat(Protocol):
    """Signal that a scheduled job succeeded, whose absence raises an alert."""

    async def beat(self) -> None:
        """Send the signal. Never raises: a signal that is lost does not undo the job."""
        ...


@dataclass(frozen=True)
class DemoServices:
    """Everything that the reset of the demo depends on."""

    demo: DemoWorkspace
    clock: Clock
    unit_of_work: UnitOfWork
    heartbeat: Heartbeat
