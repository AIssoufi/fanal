"""Tests of the queue of jobs on the migrated database: which job is due, how it is settled, and
how two dispatchers share the queue."""

import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine, delete, select, text, update
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine

from fanal.adapters.database.due_times import take_committed_due_times
from fanal.adapters.database.models import Job, Workspace
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.domain.jobs import JobStatus

pytestmark = [pytest.mark.database, pytest.mark.anyio]

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the tests."""

EMAIL_KINDS = {"send_email"}
"""Kinds of jobs that the tests take."""


@pytest.fixture
async def engine(migrated_engine: Engine) -> AsyncIterator[AsyncEngine]:
    """Async engine on the migrated database, whose jobs are deleted after the test.

    The jobs are committed, so that two connections see them, as two dispatchers would.
    """
    async_engine = create_async_engine(migrated_engine.url.render_as_string(hide_password=False))
    yield async_engine
    async with async_engine.begin() as connection:
        await connection.execute(text("TRUNCATE jobs"))
    await async_engine.dispose()


@pytest.fixture
async def workspace_id(engine: AsyncEngine) -> AsyncIterator[uuid.UUID]:
    """Workspace of the jobs of the tests, deleted after the test with its jobs."""
    async with AsyncSession(engine) as session:
        workspace = Workspace(name="Maison Lumen")
        session.add(workspace)
        await session.flush()
        created_id = workspace.id
        await session.commit()
    yield created_id
    async with engine.begin() as connection:
        await connection.execute(delete(Workspace).where(Workspace.id == created_id))


async def enqueue(engine: AsyncEngine, *jobs: tuple[str, dict[str, str], datetime]) -> None:
    """Add and commit jobs: kind, payload and time they are due."""
    async with AsyncSession(engine) as session:
        queue = SqlJobs(session)
        for kind, payload, run_at in jobs:
            await queue.enqueue(kind=kind, payload=payload, run_at=run_at)
        await session.commit()


async def test_takes_the_oldest_due_job_of_the_kinds(engine: AsyncEngine) -> None:
    await enqueue(
        engine,
        ("send_email", {"n": "later"}, NOW + timedelta(minutes=1)),
        ("send_email", {"n": "second"}, NOW - timedelta(minutes=1)),
        ("publish_target", {"n": "other kind"}, NOW - timedelta(hours=1)),
        ("send_email", {"n": "first"}, NOW - timedelta(minutes=2)),
    )

    async with AsyncSession(engine) as session:
        job = await SqlJobs(session).take_next_due(kinds=EMAIL_KINDS, now=NOW)

    assert job is not None
    assert (job.kind, job.payload, job.attempts) == ("send_email", {"n": "first"}, 0)


async def test_settles_jobs_that_ran_or_failed(engine: AsyncEngine) -> None:
    await enqueue(
        engine,
        ("send_email", {"token": "secret", "n": "1"}, NOW - timedelta(minutes=2)),
        ("send_email", {"n": "2"}, NOW - timedelta(minutes=1)),
    )

    async with AsyncSession(engine) as session:
        queue = SqlJobs(session)
        done = await queue.take_next_due(kinds=EMAIL_KINDS, now=NOW)
        assert done is not None
        await queue.mark_done(job_id=done.id, payload={"n": "1"})
        failed = await queue.take_next_due(kinds=EMAIL_KINDS, now=NOW)
        assert failed is not None
        await queue.mark_failed(job_id=failed.id, error="TimeoutError: no answer")
        assert await queue.take_next_due(kinds=EMAIL_KINDS, now=NOW) is None
        await session.commit()

        rows = {
            job.id: job
            for job in await session.scalars(select(Job).execution_options(populate_existing=True))
        }
    assert (rows[done.id].status, rows[done.id].attempts) == (JobStatus.DONE, 1)
    assert rows[done.id].payload == {"n": "1"}
    assert (rows[failed.id].status, rows[failed.id].attempts) == (JobStatus.FAILED, 1)
    assert rows[failed.id].last_error == "TimeoutError: no answer"
    assert rows[failed.id].payload == {"n": "2"}


async def test_replaces_the_payload_of_a_job_failed_for_good(engine: AsyncEngine) -> None:
    await enqueue(engine, ("send_email", {"token": "secret", "n": "1"}, NOW))

    async with AsyncSession(engine) as session:
        queue = SqlJobs(session)
        job = await queue.take_next_due(kinds=EMAIL_KINDS, now=NOW)
        assert job is not None
        await queue.mark_failed(job_id=job.id, error="TimeoutError: late", payload={"n": "1"})
        row = await session.get(Job, job.id, populate_existing=True)
        assert row is not None
        assert (row.status, row.payload) == (JobStatus.FAILED, {"n": "1"})


async def test_queues_a_failed_try_again_for_later(engine: AsyncEngine) -> None:
    await enqueue(engine, ("send_email", {"n": "1"}, NOW - timedelta(minutes=1)))
    later = NOW + timedelta(minutes=5)

    async with AsyncSession(engine) as session:
        queue = SqlJobs(session)
        job = await queue.take_next_due(kinds=EMAIL_KINDS, now=NOW)
        assert job is not None
        assert job.workspace_id is None
        await queue.retry(job_id=job.id, run_at=later, error="TimeoutError: no answer")
        assert await queue.take_next_due(kinds=EMAIL_KINDS, now=NOW) is None
        await session.commit()

        again = await queue.take_next_due(kinds=EMAIL_KINDS, now=later)
        row = await session.get(Job, job.id, populate_existing=True)
    assert again is not None
    assert (again.id, again.attempts, again.payload) == (job.id, 1, {"n": "1"})
    assert row is not None
    assert (row.status, row.run_at, row.last_error) == (
        JobStatus.QUEUED,
        later,
        "TimeoutError: no answer",
    )


async def test_skips_a_job_that_another_dispatcher_holds(engine: AsyncEngine) -> None:
    await enqueue(
        engine,
        ("send_email", {"n": "first"}, NOW - timedelta(minutes=2)),
        ("send_email", {"n": "second"}, NOW - timedelta(minutes=1)),
    )

    async with AsyncSession(engine) as holder, AsyncSession(engine) as other:
        held = await SqlJobs(holder).take_next_due(kinds=EMAIL_KINDS, now=NOW)
        taken = await SqlJobs(other).take_next_due(kinds=EMAIL_KINDS, now=NOW)

        assert held is not None
        assert taken is not None
        assert (held.payload, taken.payload) == ({"n": "first"}, {"n": "second"})


PUBLISH_KINDS = {"publish_target"}
"""Kinds of jobs that publish a post."""

POST_A = {"post_id": "a"}
"""What the payloads of the jobs of the post `a` hold."""


async def enqueue_in(
    engine: AsyncEngine, *jobs: tuple[str, dict[str, str], uuid.UUID | None]
) -> None:
    """Add and commit jobs due now: kind, payload and workspace."""
    async with AsyncSession(engine) as session:
        queue = SqlJobs(session)
        for kind, payload, workspace in jobs:
            await queue.enqueue(kind=kind, payload=payload, run_at=NOW, workspace_id=workspace)
        await session.commit()


async def payloads_left(engine: AsyncEngine) -> list[dict[str, str]]:
    """Return the payloads of the jobs left, ordered by post then account."""
    async with AsyncSession(engine) as session:
        payloads = await session.scalars(select(Job.payload))
        return sorted(payloads, key=lambda payload: (payload["post_id"], payload["account_id"]))


async def test_cancels_the_queued_jobs_of_a_post(
    engine: AsyncEngine, workspace_id: uuid.UUID
) -> None:
    await enqueue_in(
        engine,
        ("publish_target", {"post_id": "a", "account_id": "1"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "2"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "done"}, workspace_id),
        ("publish_target", {"post_id": "b", "account_id": "1"}, workspace_id),
        ("send_email", {"post_id": "a", "account_id": "other kind"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "no workspace"}, None),
    )
    async with engine.begin() as connection:
        await connection.execute(
            update(Job)
            .where(Job.payload["account_id"].astext == "done")
            .values(status=JobStatus.DONE)
        )

    async with AsyncSession(engine) as session:
        await SqlJobs(session).cancel_queued(
            kind="publish_target", workspace_id=workspace_id, matching=POST_A
        )
        await session.commit()

    assert await payloads_left(engine) == [
        {"post_id": "a", "account_id": "done"},
        {"post_id": "a", "account_id": "no workspace"},
        {"post_id": "a", "account_id": "other kind"},
        {"post_id": "b", "account_id": "1"},
    ]


async def test_skips_a_job_that_a_dispatcher_holds_rather_than_wait(
    engine: AsyncEngine, workspace_id: uuid.UUID
) -> None:
    await enqueue_in(
        engine,
        ("publish_target", {"post_id": "a", "account_id": "held"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "free"}, workspace_id),
    )

    async with AsyncSession(engine) as dispatcher, AsyncSession(engine) as team:
        held = await SqlJobs(dispatcher).take_next_due(kinds=PUBLISH_KINDS, now=NOW)
        assert held is not None
        # A wait for the lock fails the test at once instead of hanging it.
        await team.execute(text("SET LOCAL lock_timeout = '1s'"))
        await SqlJobs(team).cancel_queued(
            kind="publish_target", workspace_id=workspace_id, matching=POST_A
        )
        await team.commit()
        await dispatcher.rollback()

    assert held.payload["account_id"] in {"held", "free"}
    assert await payloads_left(engine) == [held.payload]


LATER = NOW + timedelta(days=2)
"""Date that the jobs of a moved post get."""


async def run_times(engine: AsyncEngine) -> dict[str, datetime]:
    """Return the due time of each job, by its account."""
    async with AsyncSession(engine) as session:
        rows = await session.execute(select(Job.payload["account_id"].astext, Job.run_at))
        return dict(rows.tuples().all())


async def test_moves_the_queued_jobs_of_a_post(
    engine: AsyncEngine, workspace_id: uuid.UUID
) -> None:
    await enqueue_in(
        engine,
        ("publish_target", {"post_id": "a", "account_id": "1"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "2"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "done"}, workspace_id),
        ("publish_target", {"post_id": "b", "account_id": "other post"}, workspace_id),
        ("send_email", {"post_id": "a", "account_id": "other kind"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "no workspace"}, None),
    )
    async with engine.begin() as connection:
        await connection.execute(
            update(Job)
            .where(Job.payload["account_id"].astext == "done")
            .values(status=JobStatus.DONE)
        )
    before = await run_times(engine)

    async with AsyncSession(engine) as session:
        are_moved = await SqlJobs(session).reschedule_queued(
            kind="publish_target", workspace_id=workspace_id, matching=POST_A, run_at=LATER
        )
        await session.commit()
        due_times = take_committed_due_times(session)

    assert are_moved
    assert due_times == [LATER]
    assert await run_times(engine) == {**before, "1": LATER, "2": LATER}


async def test_moves_no_job_when_a_dispatcher_holds_one(
    engine: AsyncEngine, workspace_id: uuid.UUID
) -> None:
    await enqueue_in(
        engine,
        ("publish_target", {"post_id": "a", "account_id": "1"}, workspace_id),
        ("publish_target", {"post_id": "a", "account_id": "2"}, workspace_id),
    )
    before = await run_times(engine)

    async with AsyncSession(engine) as dispatcher, AsyncSession(engine) as team:
        await SqlJobs(dispatcher).take_next_due(kinds=PUBLISH_KINDS, now=NOW)
        # A wait for the lock fails the test at once instead of hanging it.
        await team.execute(text("SET LOCAL lock_timeout = '1s'"))
        are_moved = await SqlJobs(team).reschedule_queued(
            kind="publish_target", workspace_id=workspace_id, matching=POST_A, run_at=LATER
        )
        await team.commit()
        await dispatcher.rollback()

    assert not are_moved
    assert await run_times(engine) == before
