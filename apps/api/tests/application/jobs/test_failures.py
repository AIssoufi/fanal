"""Tests of what a job that failed becomes: tried again later, or failed for good."""

from datetime import timedelta

import pytest

from fanal.application.jobs.failures import ERROR_MAX_LENGTH, describe_error, settle_failure
from fanal.application.jobs.ports import JobOutcome
from fanal.domain.jobs import MAX_ATTEMPTS, JobStatus
from tests.application.auth.fakes import START, InMemoryJobs

pytestmark = pytest.mark.anyio


def test_describes_an_error_by_its_kind_and_its_message() -> None:
    assert describe_error(ConnectionError("No answer")) == "ConnectionError: No answer"
    assert describe_error(RuntimeError()) == "RuntimeError: "


def test_cuts_a_long_message() -> None:
    reason = describe_error(ValueError("x" * 2000))

    assert len(reason) == ERROR_MAX_LENGTH
    assert reason.startswith("ValueError: xxx")


@pytest.mark.parametrize(
    ("attempts", "delay"),
    [(0, timedelta(minutes=1)), (1, timedelta(minutes=5)), (3, timedelta(minutes=15))],
)
async def test_queues_the_job_again_after_its_delay(attempts: int, delay: timedelta) -> None:
    jobs = InMemoryJobs()
    await jobs.enqueue(kind="send_email", payload={}, run_at=START)
    [fake] = jobs.jobs
    fake.attempts = attempts
    job = await jobs.take_next_due(kinds={"send_email"}, now=START)
    assert job is not None

    outcome = await settle_failure(job=job, error=TimeoutError("late"), jobs=jobs, now=START)

    assert outcome is JobOutcome.RETRIED
    assert (fake.status, fake.attempts, fake.run_at) == (
        JobStatus.QUEUED,
        attempts + 1,
        START + delay,
    )
    assert fake.last_error == "TimeoutError: late"


async def test_fails_the_job_after_its_last_try() -> None:
    jobs = InMemoryJobs()
    await jobs.enqueue(kind="send_email", payload={}, run_at=START)
    [fake] = jobs.jobs
    fake.attempts = MAX_ATTEMPTS - 1
    job = await jobs.take_next_due(kinds={"send_email"}, now=START)
    assert job is not None

    outcome = await settle_failure(job=job, error=TimeoutError("late"), jobs=jobs, now=START)

    assert outcome is JobOutcome.FAILED
    assert (fake.status, fake.attempts, fake.run_at) == (JobStatus.FAILED, MAX_ATTEMPTS, START)
