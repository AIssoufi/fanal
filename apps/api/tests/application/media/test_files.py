"""Tests of the deletion of the media files through the queue, on in-memory doubles."""

from datetime import timedelta
from typing import Any

import pytest

from fanal.application.jobs.dispatch import DispatchReport
from fanal.application.media.files import (
    DELETE_MEDIA_FILES_JOB,
    FILES_PER_JOB,
    LATE_UPLOADS_DELAY,
    delete_media_files_payload,
    enqueue_file_deletions,
    read_file_keys,
)
from fanal.domain.jobs import JobStatus
from tests.application.auth.fakes import START, InMemoryJobs
from tests.application.jobs.fakes import Doubles
from tests.application.publishing.fakes import WORKSPACE_ID

pytestmark = pytest.mark.anyio

KEYS = ["space/photo.jpg", "space/video.mp4"]
"""Keys of two files."""


@pytest.fixture
def doubles() -> Doubles:
    """Doubles of the dispatcher, without any job."""
    return Doubles()


async def test_queues_the_files_at_once_then_again_after_the_late_uploads() -> None:
    queue = InMemoryJobs()

    await enqueue_file_deletions(keys=KEYS, queue=queue, now=START)

    assert [(job.kind, job.payload, job.run_at, job.workspace_id) for job in queue.jobs] == [
        (DELETE_MEDIA_FILES_JOB, {"keys": KEYS}, START, None),
        (DELETE_MEDIA_FILES_JOB, {"keys": KEYS}, START + LATE_UPLOADS_DELAY, None),
    ]


async def test_queues_nothing_without_files() -> None:
    queue = InMemoryJobs()

    await enqueue_file_deletions(keys=[], queue=queue, now=START)

    assert queue.jobs == []


async def test_splits_many_files_into_short_jobs() -> None:
    queue = InMemoryJobs()
    keys = [f"space/{number}.jpg" for number in range(FILES_PER_JOB + 1)]

    await enqueue_file_deletions(keys=keys, queue=queue, now=START, workspace_id=WORKSPACE_ID)

    due_now = [job for job in queue.jobs if job.run_at == START]
    assert [len(job.payload["keys"]) for job in due_now] == [FILES_PER_JOB, 1]
    assert [key for job in due_now for key in job.payload["keys"]] == keys
    assert {job.workspace_id for job in queue.jobs} == {WORKSPACE_ID}


async def test_deletes_the_files_then_forgets_their_keys(doubles: Doubles) -> None:
    await enqueue_file_deletions(keys=KEYS, queue=doubles.jobs, now=START)

    report = await doubles.dispatch()

    assert report == DispatchReport(done=1)
    assert doubles.media_files.deleted == KEYS
    assert (doubles.jobs.jobs[0].status, doubles.jobs.jobs[0].payload) == (JobStatus.DONE, {})
    assert doubles.jobs.jobs[1].status is JobStatus.QUEUED


async def test_tries_again_the_files_that_the_storage_did_not_delete(doubles: Doubles) -> None:
    doubles.media_files.failing = {KEYS[1]}
    await enqueue_file_deletions(keys=KEYS, queue=doubles.jobs, now=START)

    failed = await doubles.dispatch()
    doubles.media_files.failing = set()
    doubles.clock.advance(timedelta(minutes=1))
    retried = await doubles.dispatch()

    assert (failed, retried) == (DispatchReport(retried=1), DispatchReport(done=1))
    assert set(doubles.media_files.deleted) == set(KEYS)


async def test_keeps_the_keys_of_the_files_that_stay_after_the_last_try(doubles: Doubles) -> None:
    doubles.media_files.failing = {KEYS[0]}
    await enqueue_file_deletions(keys=KEYS, queue=doubles.jobs, now=START)
    job = doubles.jobs.jobs[0]
    job.attempts = 4

    report = await doubles.dispatch()

    assert report == DispatchReport(failed=1)
    assert (job.status, job.payload) == (JobStatus.FAILED, {"keys": KEYS})


@pytest.mark.parametrize("payload", [{}, {"keys": None}, {"keys": "a.jpg"}, {"keys": ["a", 1]}])
async def test_fails_at_once_without_readable_keys(
    doubles: Doubles, payload: dict[str, Any]
) -> None:
    await doubles.jobs.enqueue(kind=DELETE_MEDIA_FILES_JOB, payload=payload, run_at=START)

    report = await doubles.dispatch()

    assert report == DispatchReport(failed=1)
    assert doubles.media_files.deleted == []


def test_reads_back_the_keys_it_writes() -> None:
    assert read_file_keys(delete_media_files_payload(KEYS)) == KEYS
