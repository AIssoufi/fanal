"""Tests of the due times that a session keeps for the alarm of the dispatcher, on the migrated
database: those of the committed jobs only, and the queued jobs whose wake-ups a run sets again."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy import Engine, text, update
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine

from fanal.adapters.database.due_times import take_committed_due_times
from fanal.adapters.database.models import Job
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.domain.jobs import JobStatus

pytestmark = [pytest.mark.database, pytest.mark.anyio]

NOW = datetime(2026, 12, 6, 14, 45, tzinfo=UTC)
"""Time of the tests."""

SOON = NOW + timedelta(minutes=10)
"""Due time of a job of the tests."""

LATER = NOW + timedelta(hours=3)
"""Due time of another job."""

EMAIL = "send_email"
"""Kind of the jobs of the tests."""

PAYLOAD = {"template": "password_reset"}
"""Payload of the jobs of the tests."""


@pytest.fixture
async def engine(migrated_engine: Engine) -> AsyncIterator[AsyncEngine]:
    """Async engine on the migrated database, whose jobs are deleted after the test."""
    async_engine = create_async_engine(migrated_engine.url.render_as_string(hide_password=False))
    yield async_engine
    async with async_engine.begin() as connection:
        await connection.execute(text("TRUNCATE jobs"))
    await async_engine.dispose()


async def test_keeps_the_due_times_of_the_committed_jobs(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        jobs = SqlJobs(session)
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=SOON)
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=LATER)
        assert take_committed_due_times(session) == []

        await session.commit()

        assert take_committed_due_times(session) == [SOON, LATER]
        assert take_committed_due_times(session) == []


async def test_forgets_the_due_times_of_rolled_back_jobs(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        jobs = SqlJobs(session)
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=SOON)
        await session.rollback()
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=LATER)
        await session.commit()

        assert take_committed_due_times(session) == [LATER]


async def test_keeps_nothing_for_a_session_closed_without_a_commit(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        await SqlJobs(session).enqueue(kind=EMAIL, payload=PAYLOAD, run_at=SOON)

    assert take_committed_due_times(session) == []


async def test_keeps_the_due_time_of_a_job_queued_again(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        jobs = SqlJobs(session)
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=NOW)
        await session.commit()
        take_committed_due_times(session)
        job = await jobs.take_next_due(kinds={EMAIL}, now=NOW)
        assert job is not None

        await jobs.retry(job_id=job.id, run_at=SOON, error="Resend answered 503")
        await session.commit()

        assert take_committed_due_times(session) == [SOON]


async def test_waits_for_the_whole_transaction_past_a_savepoint(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        jobs = SqlJobs(session)
        await session.begin()
        async with session.begin_nested():
            await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=SOON)
        assert take_committed_due_times(session) == []

        await session.commit()

        assert take_committed_due_times(session) == [SOON]


async def test_keeps_the_due_times_of_a_rolled_back_savepoint(engine: AsyncEngine) -> None:
    """A wake-up for nothing, at worst, rather than a job without its wake-up."""
    async with AsyncSession(engine) as session:
        jobs = SqlJobs(session)
        await session.begin()
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=SOON)
        savepoint = await session.begin_nested()
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=LATER)
        await savepoint.rollback()

        await session.commit()

        assert take_committed_due_times(session) == [SOON, LATER]


async def test_lists_the_due_times_of_the_queued_jobs_to_wake_for(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        jobs = SqlJobs(session)
        for kind, run_at in [
            (EMAIL, NOW - timedelta(minutes=30)),
            (EMAIL, SOON),
            (EMAIL, SOON),
            (EMAIL, NOW + timedelta(minutes=70)),
            (EMAIL, NOW + timedelta(minutes=71)),
            ("unknown_kind", SOON - timedelta(minutes=1)),
        ]:
            await jobs.enqueue(kind=kind, payload=PAYLOAD, run_at=run_at)
        await jobs.enqueue(kind=EMAIL, payload=PAYLOAD, run_at=NOW - timedelta(minutes=1))
        await session.execute(
            update(Job)
            .where(Job.run_at == NOW - timedelta(minutes=1))
            .values(status=JobStatus.DONE)
        )
        await session.commit()

        due_times = await jobs.due_times_until(kinds={EMAIL}, until=NOW + timedelta(minutes=70))

    assert sorted(due_times) == [
        NOW - timedelta(minutes=30),
        SOON,
        NOW + timedelta(minutes=70),
    ]
