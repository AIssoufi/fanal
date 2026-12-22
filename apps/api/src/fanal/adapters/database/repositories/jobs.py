"""Queue of the background jobs, in Postgres."""

import uuid
from collections.abc import Collection
from datetime import datetime

from sqlalchemy import Select, delete, insert, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.due_times import note_due_time
from fanal.adapters.database.models import Job
from fanal.application.jobs.ports import JobPayload, StoredJob
from fanal.domain.jobs import JobStatus


def _select_queued(
    *, kind: str, workspace_id: uuid.UUID, matching: JobPayload
) -> Select[uuid.UUID]:
    """Return the query of the ids of the queued jobs of a kind and a workspace whose payload
    holds the values of `matching`."""
    return select(Job.id).where(
        Job.kind == kind,
        Job.workspace_id == workspace_id,
        Job.status == JobStatus.QUEUED,
        Job.payload.contains(matching),
    )


class SqlJobs:
    """Jobs read and written in a database session: added by the use cases, taken and settled
    by the dispatcher. The session remembers the due time of each job it adds or queues again,
    so that the API wakes the dispatcher at that time once the job is committed."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def enqueue(
        self,
        *,
        kind: str,
        payload: JobPayload,
        run_at: datetime,
        workspace_id: uuid.UUID | None = None,
    ) -> None:
        """Add a job, due from `run_at`, of a workspace or of none."""
        await self._session.execute(
            insert(Job).values(kind=kind, payload=payload, run_at=run_at, workspace_id=workspace_id)
        )
        note_due_time(session=self._session, run_at=run_at)

    async def cancel_queued(
        self, *, kind: str, workspace_id: uuid.UUID, matching: JobPayload
    ) -> None:
        """Remove the queued jobs of a kind and a workspace whose payload holds the values of
        `matching`.

        A job that a dispatcher holds is skipped rather than waited for: the dispatcher locks the
        job before the post, and the caller holds the post, so waiting could lock both forever.
        """
        free = _select_queued(
            kind=kind, workspace_id=workspace_id, matching=matching
        ).with_for_update(skip_locked=True)
        await self._session.execute(delete(Job).where(Job.id.in_(free)))

    async def reschedule_queued(
        self, *, kind: str, workspace_id: uuid.UUID, matching: JobPayload, run_at: datetime
    ) -> bool:
        """Make the queued jobs of a kind and a workspace whose payload holds the values of
        `matching` due at `run_at`; return false, without any change, when a dispatcher holds one.

        A held job is never waited for, for the reason of `cancel_queued`. The jobs keep their
        rows: a dispatcher that read one before the change checks its due time again as it locks
        it, and leaves it.
        """
        queued = _select_queued(kind=kind, workspace_id=workspace_id, matching=matching)
        free = set(await self._session.scalars(queued.with_for_update(skip_locked=True)))
        every = set(await self._session.scalars(queued))
        if free != every:
            return False
        if free:
            await self._session.execute(update(Job).where(Job.id.in_(free)).values(run_at=run_at))
            note_due_time(session=self._session, run_at=run_at)
        return True

    async def take_next_due(self, *, kinds: Collection[str], now: datetime) -> StoredJob | None:
        """Return the oldest queued job of these kinds due at `now`, locked until the end of
        the transaction, or none.

        `SKIP LOCKED` passes over the jobs that another dispatcher holds, instead of waiting.
        """
        row = (
            await self._session.execute(
                select(Job.id, Job.kind, Job.payload, Job.attempts, Job.workspace_id)
                .where(
                    Job.status == JobStatus.QUEUED,
                    Job.kind.in_(kinds),
                    Job.run_at <= now,
                )
                .order_by(Job.run_at, Job.id)
                .limit(1)
                .with_for_update(skip_locked=True)
            )
        ).one_or_none()
        if row is None:
            return None
        return StoredJob(
            id=row.id,
            kind=row.kind,
            payload=row.payload,
            attempts=row.attempts,
            workspace_id=row.workspace_id,
        )

    async def mark_done(self, *, job_id: uuid.UUID, payload: JobPayload) -> None:
        """Record that a job ran, keeping only `payload` of what it held."""
        await self._session.execute(
            update(Job)
            .where(Job.id == job_id)
            .values(status=JobStatus.DONE, attempts=Job.attempts + 1, payload=payload)
        )

    async def retry(self, *, job_id: uuid.UUID, run_at: datetime, error: str) -> None:
        """Record that a try of a job failed, with the reason, and queue it again for `run_at`."""
        await self._session.execute(
            update(Job)
            .where(Job.id == job_id)
            .values(
                status=JobStatus.QUEUED,
                attempts=Job.attempts + 1,
                run_at=run_at,
                last_error=error,
            )
        )
        note_due_time(session=self._session, run_at=run_at)

    async def mark_failed(self, *, job_id: uuid.UUID, error: str) -> None:
        """Record that a job failed, with the reason, so that it does not run again."""
        await self._session.execute(
            update(Job)
            .where(Job.id == job_id)
            .values(status=JobStatus.FAILED, attempts=Job.attempts + 1, last_error=error)
        )

    async def due_times_until(self, *, kinds: Collection[str], until: datetime) -> list[datetime]:
        """Return the due times of the queued jobs of the given kinds due by `until`, those
        already past included, such as jobs left over by a run that reached its limit: each
        needs the dispatcher. A job of another kind is left out, since no run would take it."""
        rows = await self._session.execute(
            select(Job.run_at)
            .where(Job.status == JobStatus.QUEUED, Job.kind.in_(kinds), Job.run_at <= until)
            .distinct()
        )
        return list(rows.scalars())
