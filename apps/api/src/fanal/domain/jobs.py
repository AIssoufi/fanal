"""Background jobs: publishing, e-mails and statistics, run by the dispatcher (ticket T13)."""

from enum import StrEnum


class JobStatus(StrEnum):
    """Status of a job in the queue."""

    QUEUED = "queued"
    """Waits for its run time, or for a new try."""
    RUNNING = "running"
    """Taken by a dispatcher, which locked it."""
    DONE = "done"
    FAILED = "failed"
    """Gave up after its last try."""
