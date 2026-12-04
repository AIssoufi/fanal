"""What a job that failed becomes: tried again later, or failed for good after its last try."""

from datetime import datetime

from fanal.application.jobs.ports import JobOutcome, JobStore, StoredJob
from fanal.domain.jobs import retry_delay

ERROR_MAX_LENGTH = 1000
"""Longest reason of a failure that a job keeps."""


def describe_error(error: BaseException) -> str:
    """Return the reason of a failure as a job keeps it: the kind of error and its message, cut
    to 1000 characters.

    Example:
        `describe_error(ConnectionError("No answer"))` gives `"ConnectionError: No answer"`.
    """
    return f"{type(error).__name__}: {error}"[:ERROR_MAX_LENGTH]


async def settle_failure(
    *, job: StoredJob, error: BaseException, jobs: JobStore, now: datetime
) -> JobOutcome:
    """Queue a job that just failed for its next try, or fail it for good after its last one.

    Args:
        job: Job that failed, with the tries it made before this one.
        error: Why it failed.
        jobs: Queue of the job.
        now: Time of the failure, from which the next try waits.

    Returns:
        `RETRIED` when the job runs again later, `FAILED` once it made its last try.
    """
    reason = describe_error(error)
    delay = retry_delay(job.attempts + 1)
    if delay is None:
        await jobs.mark_failed(job_id=job.id, error=reason)
        return JobOutcome.FAILED
    await jobs.retry(job_id=job.id, run_at=now + delay, error=reason)
    return JobOutcome.RETRIED
