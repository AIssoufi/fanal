"""Running a `delete_media_files` job of the queue."""

import logging

from fanal.application.jobs.failures import describe_error, settle_failure
from fanal.application.jobs.ports import JobOutcome, StoredJob
from fanal.application.jobs.services import DispatchServices
from fanal.application.media.files import read_file_keys

logger = logging.getLogger(__name__)


async def delete_media_files_job(*, job: StoredJob, services: DispatchServices) -> JobOutcome:
    """Delete the files of a `delete_media_files` job from the storage, then forget their keys.

    A file that is already gone counts as deleted. When the storage fails, the whole job is tried
    again after 1, 5, then 15 minutes, 5 times in all; it keeps the keys, so that the files that
    stay can still be found after its last try.

    Returns:
        `DONE` once every file is gone, `RETRIED` or `FAILED` when the storage failed, `FAILED`
        for an unreadable payload.
    """
    try:
        keys = read_file_keys(job.payload)
    except ValueError as error:
        logger.error("The job %s names no file: %s", job.id, error)
        await services.jobs.mark_failed(job_id=job.id, error=describe_error(error))
        return JobOutcome.FAILED
    try:
        for key in keys:
            await services.media_files.delete(key=key, now=services.clock.now())
    except Exception as error:
        logger.exception("The files of the job %s could not all be deleted.", job.id)
        return await settle_failure(
            job=job, error=error, jobs=services.jobs, now=services.clock.now()
        )
    await services.jobs.mark_done(job_id=job.id, payload={})
    return JobOutcome.DONE
