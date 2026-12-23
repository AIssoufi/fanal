"""The `delete_media_files` jobs: what they hold, written when a workspace leaves with its media
and read by the dispatcher."""

import uuid
from collections.abc import Sequence
from datetime import datetime, timedelta
from itertools import batched

from fanal.application.jobs.ports import JobPayload, JobQueue

DELETE_MEDIA_FILES_JOB = "delete_media_files"
"""Kind of the jobs that delete the files of media whose rows are gone."""

KEYS_KEY = "keys"

FILES_PER_JOB = 50
"""Most files that one job deletes, so that a job stays short."""

LATE_UPLOADS_DELAY = timedelta(hours=1)
"""When the files are deleted a second time. A browser may still send one to an address signed
just before the deletion: the address lasts 15 minutes, and a large video takes a while more to
arrive."""


def delete_media_files_payload(keys: Sequence[str]) -> JobPayload:
    """Return what a `delete_media_files` job holds: the keys of the files in the storage, which
    name nobody."""
    return {KEYS_KEY: list(keys)}


def read_file_keys(payload: JobPayload) -> list[str]:
    """Return the keys of the files that a `delete_media_files` job names.

    Raises:
        ValueError: When the payload holds no list of keys.
    """
    keys = payload.get(KEYS_KEY)
    if not isinstance(keys, list) or not all(isinstance(key, str) for key in keys):
        raise ValueError("A delete_media_files job names the keys of its files.")
    return keys


async def enqueue_file_deletions(
    *, keys: Sequence[str], queue: JobQueue, now: datetime, workspace_id: uuid.UUID | None = None
) -> None:
    """Queue the deletion of the files of these keys, at once then `LATE_UPLOADS_DELAY` later.

    Args:
        keys: Keys of the files in the storage; none queues nothing.
        queue: Queue of the jobs, in the transaction that deletes the media.
        now: Time of the deletion.
        workspace_id: Workspace of the jobs; none when it leaves with its media, since the jobs
            of a workspace leave with it.
    """
    for run_at in (now, now + LATE_UPLOADS_DELAY):
        for batch in batched(keys, FILES_PER_JOB, strict=False):
            await queue.enqueue(
                kind=DELETE_MEDIA_FILES_JOB,
                payload=delete_media_files_payload(batch),
                run_at=run_at,
                workspace_id=workspace_id,
            )
