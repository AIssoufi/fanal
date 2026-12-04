"""Tests of what a `publish_target` job holds."""

import uuid

import pytest

from fanal.application.publishing.jobs import publish_target_payload, read_target_key
from fanal.application.publishing.ports import TargetKey

WORKSPACE_ID = uuid.UUID("0b6f3c1e-7d4a-4c2b-9e8f-1a2b3c4d5e6f")
POST_ID = uuid.UUID("7c1e0a52-0001-4b6d-8e2f-3a4b5c6d7e8f")
ACCOUNT_ID = uuid.UUID("7c1e0a52-0002-4b6d-8e2f-3a4b5c6d7e8f")


def test_reads_the_target_that_the_payload_names() -> None:
    payload = publish_target_payload(post_id=POST_ID, account_id=ACCOUNT_ID)

    assert payload == {"post_id": str(POST_ID), "account_id": str(ACCOUNT_ID)}
    assert read_target_key(payload=payload, workspace_id=WORKSPACE_ID) == TargetKey(
        workspace_id=WORKSPACE_ID, post_id=POST_ID, account_id=ACCOUNT_ID
    )


@pytest.mark.parametrize(
    "payload",
    [
        {},
        {"post_id": str(POST_ID)},
        {"account_id": str(ACCOUNT_ID)},
        {"post_id": None, "account_id": str(ACCOUNT_ID)},
        {"post_id": 12, "account_id": 13},
        {"post_id": "", "account_id": str(ACCOUNT_ID)},
        {"post_id": "lumen", "account_id": str(ACCOUNT_ID)},
    ],
)
def test_refuses_a_payload_without_two_ids(payload: dict[str, object]) -> None:
    with pytest.raises(ValueError, match=r"names its post|badly formed"):
        read_target_key(payload=payload, workspace_id=WORKSPACE_ID)


def test_refuses_a_job_without_workspace() -> None:
    payload = publish_target_payload(post_id=POST_ID, account_id=ACCOUNT_ID)

    with pytest.raises(ValueError, match="belongs to a workspace"):
        read_target_key(payload=payload, workspace_id=None)
