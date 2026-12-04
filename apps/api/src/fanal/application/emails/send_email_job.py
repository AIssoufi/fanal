"""Running a `send_email` job of the queue."""

import logging

from fanal.application.emails.messages import (
    InvalidEmailPayloadError,
    sent_payload,
    write_email,
)
from fanal.application.jobs.failures import describe_error, settle_failure
from fanal.application.jobs.ports import JobOutcome, StoredJob
from fanal.application.jobs.services import DispatchServices

logger = logging.getLogger(__name__)


async def send_email_job(*, job: StoredJob, services: DispatchServices) -> JobOutcome:
    """Send the e-mail of a `send_email` job, then keep only its template.

    A delivery that fails is tried again after 1, 5, then 15 minutes, 5 times in all; the job
    keeps the address and the values of the e-mail until it is sent or fails for good. A payload
    that names no known e-mail fails at once.

    Returns:
        `DONE` once sent, `RETRIED` or `FAILED` when the delivery failed, `FAILED` for an
        unreadable payload.
    """
    try:
        message = write_email(payload=job.payload, web_app_url=services.web_app_url)
    except InvalidEmailPayloadError as error:
        logger.error("The job %s names no e-mail: %s", job.id, error)
        await services.jobs.mark_failed(job_id=job.id, error=describe_error(error))
        return JobOutcome.FAILED
    try:
        await services.sender.send(message)
    except Exception as error:
        logger.exception("The e-mail of the job %s could not be sent.", job.id)
        return await settle_failure(
            job=job, error=error, jobs=services.jobs, now=services.clock.now()
        )
    await services.jobs.mark_done(job_id=job.id, payload=sent_payload(job.payload))
    return JobOutcome.DONE
