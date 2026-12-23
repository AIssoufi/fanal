"""What a job that failed becomes: tried again later, or failed for good after its last try."""

import re
from datetime import datetime

from fanal.application.jobs.ports import JobOutcome, JobPayload, JobStore, StoredJob
from fanal.domain.jobs import retry_delay

ERROR_MAX_LENGTH = 1000
"""Longest reason of a failure that a job keeps."""

EMAIL_ADDRESS = re.compile(r"[^\s@<>\"'(),;:]+@[^\s@<>\"'(),;:]+")
"""E-mail address in the message of an error, such as the answer of Resend to a refused one."""

HIDDEN_ADDRESS = "[address]"
"""What the reason of a failure says in place of an e-mail address."""


def describe_error(error: BaseException) -> str:
    """Return the reason of a failure as a job keeps it: the kind of error and its message, cut
    to 1000 characters, without the e-mail addresses it quotes. The job may outlive the account
    of the person, whose address leaves the database with it.

    Example:
        `describe_error(ConnectionError("No answer for camille@maisonlumen.fr"))` gives
        `"ConnectionError: No answer for [address]"`.
    """
    message = EMAIL_ADDRESS.sub(HIDDEN_ADDRESS, str(error))
    return f"{type(error).__name__}: {message}"[:ERROR_MAX_LENGTH]


async def settle_failure(
    *,
    job: StoredJob,
    error: BaseException,
    jobs: JobStore,
    now: datetime,
    kept_payload: JobPayload | None = None,
) -> JobOutcome:
    """Queue a job that just failed for its next try, or fail it for good after its last one.

    Args:
        job: Job that failed, with the tries it made before this one.
        error: Why it failed.
        jobs: Queue of the job.
        now: Time of the failure, from which the next try waits.
        kept_payload: What the job keeps of its payload once it failed for good; all of it when
            left out.

    Returns:
        `RETRIED` when the job runs again later, `FAILED` once it made its last try.
    """
    reason = describe_error(error)
    delay = retry_delay(job.attempts + 1)
    if delay is None:
        await jobs.mark_failed(job_id=job.id, error=reason, payload=kept_payload)
        return JobOutcome.FAILED
    await jobs.retry(job_id=job.id, run_at=now + delay, error=reason)
    return JobOutcome.RETRIED
