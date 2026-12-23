"""Running the jobs whose time has come, as the dispatcher does each time it runs: at the time
of each job in production, woken by Cloud Tasks, and each hour (ADR 0009), or with
`uv run fanal dispatch`."""

from collections import Counter
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Protocol

from fanal.application.emails.messages import SEND_EMAIL_JOB
from fanal.application.emails.send_email_job import send_email_job
from fanal.application.jobs.ports import JobOutcome, StoredJob
from fanal.application.jobs.services import DispatchServices
from fanal.application.media.delete_media_files_job import delete_media_files_job
from fanal.application.media.files import DELETE_MEDIA_FILES_JOB
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB
from fanal.application.publishing.publish_target_job import publish_target_job

DISPATCH_BATCH_SIZE = 20
"""Most jobs that one run takes, so that a run stays short."""


class JobRunner(Protocol):
    """Runs one job of a kind."""

    async def __call__(self, *, job: StoredJob, services: DispatchServices) -> JobOutcome:
        """Run the job, settle it in the queue, and return what it did."""
        ...


JOB_RUNNERS: Mapping[str, JobRunner] = {
    PUBLISH_TARGET_JOB: publish_target_job,
    SEND_EMAIL_JOB: send_email_job,
    DELETE_MEDIA_FILES_JOB: delete_media_files_job,
}
"""What runs each kind of job that the dispatcher takes."""


@dataclass(frozen=True)
class DispatchReport:
    """What a run of the dispatcher did, job by job."""

    done: int = 0
    skipped: int = 0
    retried: int = 0
    failed: int = 0


async def run_job(*, job: StoredJob, services: DispatchServices) -> JobOutcome:
    """Run one job with the runner of its kind."""
    return await JOB_RUNNERS[job.kind](job=job, services=services)


async def dispatch_due_jobs(
    *, services: DispatchServices, limit: int = DISPATCH_BATCH_SIZE
) -> DispatchReport:
    """Run the jobs whose time has come, the oldest first, one job and one transaction at a time.

    Each job is locked while it runs, so that two dispatchers never run the same one, and saved
    as soon as it is settled: a run that stops halfway keeps what it did.

    Args:
        services: Dependencies of the dispatcher.
        limit: Most jobs to take.
    """
    outcomes: Counter[JobOutcome] = Counter()
    for _ in range(limit):
        job = await services.jobs.take_next_due(kinds=JOB_RUNNERS.keys(), now=services.clock.now())
        if job is None:
            break
        outcomes[await run_job(job=job, services=services)] += 1
        await services.unit_of_work.commit()
    return DispatchReport(
        done=outcomes[JobOutcome.DONE],
        skipped=outcomes[JobOutcome.SKIPPED],
        retried=outcomes[JobOutcome.RETRIED],
        failed=outcomes[JobOutcome.FAILED],
    )
