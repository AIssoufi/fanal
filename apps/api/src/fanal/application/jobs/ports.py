"""What the queue of jobs needs from the outside, as interfaces, and the records they exchange."""

import uuid
from collections.abc import Collection
from dataclasses import dataclass
from datetime import datetime
from typing import Any, Protocol

type JobPayload = dict[str, Any]
"""What a job needs to run, stored as JSON: plain values only."""


@dataclass(frozen=True)
class StoredJob:
    """Job taken from the queue to run."""

    id: uuid.UUID
    kind: str
    payload: JobPayload
    attempts: int
    """Tries made before this one."""


class JobQueue(Protocol):
    """Adds jobs to the queue, in the transaction of the use case that asks for them."""

    async def enqueue(self, *, kind: str, payload: JobPayload, run_at: datetime) -> None:
        """Add a job, due from `run_at`."""
        ...


class JobStore(Protocol):
    """Jobs of the queue, as the dispatcher takes and settles them."""

    async def take_next_due(self, *, kinds: Collection[str], now: datetime) -> StoredJob | None:
        """Return the oldest queued job of these kinds due at `now`, locked until the end of
        the transaction, or none. A job that another dispatcher holds is skipped."""
        ...

    async def mark_done(self, *, job_id: uuid.UUID, payload: JobPayload) -> None:
        """Record that a job ran, keeping only `payload` of what it held."""
        ...

    async def mark_failed(self, *, job_id: uuid.UUID, error: str) -> None:
        """Record that a job failed, with the reason, so that it does not run again."""
        ...
