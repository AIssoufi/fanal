"""Sending the e-mails whose jobs are due, as the dispatcher does each time it runs.

The ticket T13 adds the other jobs, the new tries after a failure and `POST /internal/dispatch`.
"""

import logging
from dataclasses import dataclass

from fanal.application.emails.messages import SEND_EMAIL_JOB, sent_payload, write_email
from fanal.application.emails.ports import EmailServices

logger = logging.getLogger(__name__)

DISPATCH_BATCH_SIZE = 20
"""Most jobs that one run takes, so that a run stays short."""

ERROR_MAX_LENGTH = 1000
"""Longest reason of a failure that a job keeps."""


@dataclass(frozen=True)
class EmailReport:
    """What a run of the dispatcher did with the e-mails."""

    sent: int = 0
    failed: int = 0


async def send_due_emails(
    *, services: EmailServices, limit: int = DISPATCH_BATCH_SIZE
) -> EmailReport:
    """Send the e-mails whose jobs are due, one job and one transaction at a time.

    Each job is locked while it runs, so that two dispatchers never send the same e-mail, and
    saved as soon as it is settled: a run that stops halfway keeps what it sent. A job that fails
    is not tried again.

    Args:
        services: Dependencies of the use case.
        limit: Most jobs to take.
    """
    sent = failed = 0
    for _ in range(limit):
        job = await services.jobs.take_next_due(kinds={SEND_EMAIL_JOB}, now=services.clock.now())
        if job is None:
            break
        try:
            message = write_email(payload=job.payload, web_app_url=services.web_app_url)
            await services.sender.send(message)
        except Exception as error:
            logger.exception("The e-mail of the job %s could not be sent.", job.id)
            reason = f"{type(error).__name__}: {error}"[:ERROR_MAX_LENGTH]
            await services.jobs.mark_failed(job_id=job.id, error=reason)
            failed += 1
        else:
            await services.jobs.mark_done(job_id=job.id, payload=sent_payload(job.payload))
            sent += 1
        await services.unit_of_work.commit()
    return EmailReport(sent=sent, failed=failed)
