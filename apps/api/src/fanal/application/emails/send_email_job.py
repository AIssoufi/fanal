"""Running a `send_email` job of the queue."""

import logging

from fanal.application.emails.former_members import drop_deleted_accounts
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
    """Send the e-mail of a `send_email` job, then keep only its template, sent or failed.

    A delivery that fails is tried again after 1, 5, then 15 minutes, 5 times in all; the job
    keeps the address and the values of the e-mail until it is sent or fails for good. A payload
    that names no known e-mail fails at once. An e-mail to an account deleted since does not
    leave, and one that names such a person says "Un ancien membre".

    Returns:
        `DONE` once sent, `SKIPPED` when its recipient is gone, `RETRIED` or `FAILED` when the
        delivery failed, `FAILED` for an unreadable payload.
    """
    kept_payload = sent_payload(job.payload)
    payload = await drop_deleted_accounts(payload=job.payload, accounts=services.accounts)
    if payload is None:
        logger.info("The e-mail of the job %s has nobody left to reach.", job.id)
        await services.jobs.mark_done(job_id=job.id, payload=kept_payload)
        return JobOutcome.SKIPPED
    try:
        message = write_email(payload=payload, web_app_url=services.web_app_url)
    except InvalidEmailPayloadError as error:
        logger.error("The job %s names no e-mail: %s", job.id, error)
        await services.jobs.mark_failed(
            job_id=job.id, error=describe_error(error), payload=kept_payload
        )
        return JobOutcome.FAILED
    try:
        await services.sender.send(message)
    except Exception as error:
        logger.exception("The e-mail of the job %s could not be sent.", job.id)
        return await settle_failure(
            job=job,
            error=error,
            jobs=services.jobs,
            now=services.clock.now(),
            kept_payload=kept_payload,
        )
    await services.jobs.mark_done(job_id=job.id, payload=kept_payload)
    return JobOutcome.DONE
