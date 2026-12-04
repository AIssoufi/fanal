"""Tests of the return of a scheduled or failed post to the drafts, and of a failed post sent
again as it is, on in-memory doubles."""

import uuid
from collections.abc import Awaitable, Callable
from datetime import timedelta

import pytest

from fanal.application.posts.errors import (
    PostNotFoundError,
    PostNotRetryableError,
    PostNotUnschedulableError,
    RoleNotAllowedError,
)
from fanal.application.posts.ports import StoredPost
from fanal.application.posts.retry_post import retry_post
from fanal.application.posts.unschedule_post import unschedule_post
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

Action = Callable[..., Awaitable[StoredPost]]
"""`unschedule_post` or `retry_post`, called with the caller, the post and the services."""

TOMORROW = START + timedelta(days=1)
"""Planned date of the scheduled posts of the tests."""

NOT_UNSCHEDULABLE = [
    status for status in PostStatus if status not in {PostStatus.SCHEDULED, PostStatus.FAILED}
]
"""Statuses of the posts that cannot go back to the drafts."""

NOT_RETRYABLE = [status for status in PostStatus if status is not PostStatus.FAILED]
"""Statuses of the posts that cannot be sent again as they are."""


async def sent_post(
    fakes: FakePostServices,
    owner: FakeUser,
    *,
    status: PostStatus = PostStatus.SCHEDULED,
    targets: dict[Network, TargetStatus] | None = None,
) -> FakePost:
    """Save a post of the workspace of `owner` on Facebook and X, with the status of each target,
    and queue the job of each pending target, due at its date."""
    workspace_id = workspace_of(owner)
    statuses = targets or {Network.FACEBOOK: TargetStatus.PENDING, Network.X: TargetStatus.PENDING}
    accounts = {
        network: fakes.posts.add_account(workspace_id=workspace_id, network=network)
        for network in statuses
    }
    post = fakes.posts.add_post(
        workspace_id=workspace_id,
        author=owner,
        status=status,
        scheduled_at=TOMORROW,
        accounts=list(accounts.values()),
        repeat_rule=RepeatRule.DAILY,
        updated_at=START - timedelta(hours=1),
    )
    post.target_statuses = {accounts[network].id: status for network, status in statuses.items()}
    for network, target_status in statuses.items():
        if target_status is TargetStatus.PENDING:
            await fakes.auth.jobs.enqueue(
                kind=PUBLISH_TARGET_JOB,
                payload=publish_target_payload(post_id=post.id, account_id=accounts[network].id),
                run_at=TOMORROW,
                workspace_id=workspace_id,
            )
    return post


async def test_sends_a_scheduled_post_back_to_the_drafts(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await sent_post(fakes, camille)
    other = await sent_post(fakes, camille)
    await fakes.auth.jobs.enqueue(
        kind="send_email", payload={"post_id": str(post.id)}, run_at=START
    )
    fakes.auth.clock.advance(timedelta(minutes=5))

    draft = await unschedule_post(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert draft.status is PostStatus.DRAFT
    assert (draft.scheduled_at, draft.repeat_rule) == (TOMORROW, RepeatRule.DAILY)
    assert len(draft.targets) == 2
    assert draft.updated_at == START + timedelta(minutes=5)
    assert fakes.posts.locked == [post.id]
    assert [(job.kind, job.payload["post_id"]) for job in fakes.auth.jobs.jobs] == [
        (PUBLISH_TARGET_JOB, str(other.id)),
        (PUBLISH_TARGET_JOB, str(other.id)),
        ("send_email", str(post.id)),
    ]
    assert fakes.auth.unit_of_work.commits == 1


async def test_keeps_the_jobs_already_run(fakes: FakePostServices, camille: FakeUser) -> None:
    post = await sent_post(fakes, camille)
    fakes.auth.jobs.jobs[0].status = JobStatus.DONE

    await unschedule_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert [job.status for job in fakes.auth.jobs.jobs] == [JobStatus.DONE]


async def test_takes_a_failed_post_back_to_change_it(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    targets = {Network.FACEBOOK: TargetStatus.PUBLISHED, Network.X: TargetStatus.FAILED}
    post = await sent_post(fakes, camille, status=PostStatus.FAILED, targets=targets)

    draft = await unschedule_post(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert draft.status is PostStatus.DRAFT
    assert {target.network: target.status for target in draft.targets} == {
        Network.FACEBOOK: TargetStatus.PUBLISHED,
        Network.X: TargetStatus.PENDING,
    }


@pytest.mark.parametrize("status", NOT_UNSCHEDULABLE)
async def test_refuses_to_send_back_a_post_neither_scheduled_nor_failed(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    post = await sent_post(fakes, camille, status=status)

    with pytest.raises(PostNotUnschedulableError, match="only a scheduled or a failed") as refused:
        await unschedule_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert refused.value.status is status
    assert post.status is status
    assert len(fakes.auth.jobs.jobs) == 2
    assert fakes.auth.unit_of_work.commits == 0


async def test_sends_a_failed_post_again_where_it_failed(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    targets = {
        Network.FACEBOOK: TargetStatus.PUBLISHED,
        Network.LINKEDIN: TargetStatus.FAILED,
        Network.X: TargetStatus.FAILED,
    }
    post = await sent_post(fakes, camille, status=PostStatus.FAILED, targets=targets)
    fakes.auth.clock.advance(timedelta(days=2))

    retried = await retry_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    now = START + timedelta(days=2)
    assert (retried.status, retried.scheduled_at, retried.updated_at) == (
        PostStatus.SCHEDULED,
        TOMORROW,
        now,
    )
    assert {target.network: target.status for target in retried.targets} == {
        Network.FACEBOOK: TargetStatus.PUBLISHED,
        Network.LINKEDIN: TargetStatus.PENDING,
        Network.X: TargetStatus.PENDING,
    }
    failed_accounts = [
        target.account_id for target in retried.targets if target.network is not Network.FACEBOOK
    ]
    assert [(job.kind, job.payload, job.run_at) for job in fakes.auth.jobs.jobs] == [
        (PUBLISH_TARGET_JOB, publish_target_payload(post_id=post.id, account_id=account_id), now)
        for account_id in sorted(failed_accounts, key=post.account_ids.index)
    ]
    assert {job.workspace_id for job in fakes.auth.jobs.jobs} == {workspace_of(camille)}
    assert fakes.posts.locked == [post.id]
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize("status", NOT_RETRYABLE)
async def test_refuses_to_send_again_a_post_that_did_not_fail(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    post = await sent_post(fakes, camille, status=status)

    with pytest.raises(PostNotRetryableError, match="only a failed post") as refused:
        await retry_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert refused.value.status is status
    assert post.status is status
    assert fakes.auth.unit_of_work.commits == 0


async def test_refuses_a_failed_post_without_a_failed_account_left(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await sent_post(
        fakes, camille, status=PostStatus.FAILED, targets={Network.FACEBOOK: TargetStatus.PUBLISHED}
    )

    with pytest.raises(PostNotRetryableError, match="no failed account left"):
        await retry_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.FAILED
    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.unit_of_work.commits == 0


@pytest.mark.parametrize(
    ("action", "status"),
    [(unschedule_post, PostStatus.SCHEDULED), (retry_post, PostStatus.FAILED)],
    ids=["unschedule", "retry"],
)
async def test_refuses_a_viewer(
    fakes: FakePostServices, camille: FakeUser, action: Action, status: PostStatus
) -> None:
    targets = {
        Network.X: TargetStatus.FAILED if status is PostStatus.FAILED else TargetStatus.PENDING
    }
    post = await sent_post(fakes, camille, status=status, targets=targets)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    with pytest.raises(RoleNotAllowedError):
        await action(caller=caller_of(viewer), post_id=post.id, services=fakes.services)

    assert post.status is status


@pytest.mark.parametrize("action", [unschedule_post, retry_post], ids=["unschedule", "retry"])
async def test_an_editor_takes_back_a_post_of_the_team(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    targets = {Network.X: TargetStatus.FAILED}
    post = await sent_post(fakes, camille, status=PostStatus.FAILED, targets=targets)
    hugo = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )

    await action(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert post.status is not PostStatus.FAILED


@pytest.mark.parametrize("action", [unschedule_post, retry_post], ids=["unschedule", "retry"])
async def test_hides_a_post_of_another_workspace_or_unknown(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    post = await sent_post(
        fakes, camille, status=PostStatus.FAILED, targets={Network.X: TargetStatus.FAILED}
    )
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    for caller, post_id in ((caller_of(other), post.id), (caller_of(camille), uuid.uuid4())):
        with pytest.raises(PostNotFoundError):
            await action(caller=caller, post_id=post_id, services=fakes.services)

    assert post.status is PostStatus.FAILED
