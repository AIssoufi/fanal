"""What the queue of jobs needs from the outside, as interfaces, and the records they exchange."""

import uuid
from collections.abc import Collection
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum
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
    workspace_id: uuid.UUID | None = None
    """Workspace of the job; none for a job outside any, such as a password reset e-mail."""


class JobQueue(Protocol):
    """Adds jobs to the queue, in the transaction of the use case that asks for them."""

    async def enqueue(
        self,
        *,
        kind: str,
        payload: JobPayload,
        run_at: datetime,
        workspace_id: uuid.UUID | None = None,
    ) -> None:
        """Add a job, due from `run_at`, of a workspace or of none, such as a password reset
        e-mail; the jobs of a workspace leave with it."""
        ...

    async def cancel_queued(
        self, *, kind: str, workspace_id: uuid.UUID, matching: JobPayload
    ) -> None:
        """Remove the queued jobs of a kind and a workspace whose payload holds the values of
        `matching`, such as the jobs of one post. A job that a dispatcher runs at that moment
        stays: it finds the change once it runs."""
        ...

    async def reschedule_queued(
        self, *, kind: str, workspace_id: uuid.UUID, matching: JobPayload, run_at: datetime
    ) -> bool:
        """Make the queued jobs of a kind and a workspace whose payload holds the values of
        `matching` due at `run_at`, all of them or none.

        Returns:
            Whether they now are: false, without any change, when a dispatcher runs one of them
            at that moment.
        """
        ...


class JobOutcome(StrEnum):
    """What running a job did, as the dispatcher counts it."""

    DONE = "done"
    """The job did its work."""
    SKIPPED = "skipped"
    """Nothing was left to do, such as a target already published or a post deleted."""
    RETRIED = "retried"
    """The job failed and waits for its next try."""
    FAILED = "failed"
    """The job failed for good, after its last try or with a payload it cannot read."""


class JobStore(JobQueue, Protocol):
    """Jobs of the queue, as the dispatcher takes and settles them, and adds the jobs of the
    posts it schedules, such as the next post of a daily one."""

    async def take_next_due(self, *, kinds: Collection[str], now: datetime) -> StoredJob | None:
        """Return the oldest queued job of these kinds due at `now`, locked until the end of
        the transaction, or none. A job that another dispatcher holds is skipped."""
        ...

    async def mark_done(self, *, job_id: uuid.UUID, payload: JobPayload) -> None:
        """Record that a job ran, keeping only `payload` of what it held."""
        ...

    async def mark_failed(
        self, *, job_id: uuid.UUID, error: str, payload: JobPayload | None = None
    ) -> None:
        """Record that a job failed, with the reason, so that it does not run again, keeping only
        `payload` of what it held, or everything when left out."""
        ...

    async def retry(self, *, job_id: uuid.UUID, run_at: datetime, error: str) -> None:
        """Record that a try of a job failed, with the reason, and queue it again for `run_at`."""
        ...

    async def due_times_until(self, *, kinds: Collection[str], until: datetime) -> list[datetime]:
        """Return the due times of the queued jobs of the given kinds due by `until`, those
        already past included."""
        ...


class DispatchAlarm(Protocol):
    """Wakes the dispatcher at the time of jobs, so that each one runs on time without a call
    every minute (ADR 0009): Cloud Tasks in production, nothing on a developer's machine."""

    async def wake_at(self, due_times: Collection[datetime]) -> None:
        """Have the dispatcher run once each due time has come. Never raises: a wake-up that
        cannot be set leaves its job to the next pass of Cloud Scheduler."""
        ...
