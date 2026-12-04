"""Background jobs: publishing, e-mails and statistics, run by the dispatcher, and when a job
that failed is tried again."""

from datetime import timedelta
from enum import StrEnum

MAX_ATTEMPTS = 5
"""Tries of a job before it fails for good, the first one included."""

RETRY_DELAYS = (timedelta(minutes=1), timedelta(minutes=5), timedelta(minutes=15))
"""Wait before each new try, after the first failure, the second, then every later one."""


class JobStatus(StrEnum):
    """Status of a job in the queue."""

    QUEUED = "queued"
    """Waits for its run time, or for a new try."""
    RUNNING = "running"
    """Taken by a dispatcher, which locked it."""
    DONE = "done"
    FAILED = "failed"
    """Gave up after its last try."""


def retry_delay(attempts: int) -> timedelta | None:
    """Return how long a job that just failed waits before its next try, or none once it made
    its last one.

    Args:
        attempts: Tries made so far, the one that just failed included, from 1.

    Raises:
        ValueError: When `attempts` is below 1: a job that never ran cannot have failed.

    Example:
        After the first failure, `retry_delay(1)` gives one minute; after the fifth,
        `retry_delay(5)` gives none: the job fails for good.
    """
    if attempts < 1:
        raise ValueError(f"A failed job made at least one try, not {attempts}.")
    if attempts >= MAX_ATTEMPTS:
        return None
    return RETRY_DELAYS[min(attempts, len(RETRY_DELAYS)) - 1]
