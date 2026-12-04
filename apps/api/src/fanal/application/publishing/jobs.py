"""The `publish_target` jobs: what they hold, written when a post is scheduled and read by the
dispatcher."""

import uuid

from fanal.application.jobs.ports import JobPayload
from fanal.application.publishing.ports import TargetKey

PUBLISH_TARGET_JOB = "publish_target"
"""Kind of the jobs that publish a post on one social account."""

POST_ID_KEY = "post_id"
ACCOUNT_ID_KEY = "account_id"


def publish_target_payload(*, post_id: uuid.UUID, account_id: uuid.UUID) -> JobPayload:
    """Return what a `publish_target` job holds: the post and the social account, as text."""
    return {POST_ID_KEY: str(post_id), ACCOUNT_ID_KEY: str(account_id)}


def post_jobs_matching(post_id: uuid.UUID) -> JobPayload:
    """Return the values that the payload of every `publish_target` job of a post holds."""
    return {POST_ID_KEY: str(post_id)}


def read_target_key(*, payload: JobPayload, workspace_id: uuid.UUID | None) -> TargetKey:
    """Return the target that a `publish_target` job names.

    Args:
        payload: What the job holds.
        workspace_id: Workspace of the job.

    Raises:
        ValueError: When the job has no workspace, or its payload lacks an id or holds one that
            is not a UUID.
    """
    if workspace_id is None:
        raise ValueError("A publish_target job belongs to a workspace.")
    post_id, account_id = payload.get(POST_ID_KEY), payload.get(ACCOUNT_ID_KEY)
    if not isinstance(post_id, str) or not isinstance(account_id, str):
        raise ValueError("A publish_target job names its post and its account.")
    return TargetKey(
        workspace_id=workspace_id, post_id=uuid.UUID(post_id), account_id=uuid.UUID(account_id)
    )
