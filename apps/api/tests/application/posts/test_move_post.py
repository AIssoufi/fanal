"""Tests of the move of a post to another date, on in-memory doubles.

The tests of `tests/api/posts/test_database.py` run it on Postgres, against the dispatcher.
"""

import uuid
from copy import deepcopy
from datetime import datetime, timedelta

import pytest

from fanal.application.posts.errors import (
    PastMoveDateError,
    PostChangedError,
    PostError,
    PostNotFoundError,
    PostNotMovableError,
    RoleNotAllowedError,
)
from fanal.application.posts.move_post import move_post
from fanal.application.posts.ports import StoredPost
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import MoveRefusal, PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import AccountSettings, Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

TOMORROW = START + timedelta(days=1)
"""Planned date of the posts of the tests."""

NEW_DATE = START + timedelta(days=5, hours=2)
"""Date that the posts of the tests move to."""

A_MOMENT = timedelta(microseconds=1)
"""Smallest step between two dates."""

MOVABLE = [
    PostStatus.DRAFT,
    PostStatus.CHANGES_REQUESTED,
    PostStatus.PENDING_REVIEW,
    PostStatus.SCHEDULED,
]
"""Statuses of the posts that an admin moves."""


async def planned_post(
    fakes: FakePostServices,
    owner: FakeUser,
    *,
    status: PostStatus = PostStatus.SCHEDULED,
    scheduled_at: datetime | None = TOMORROW,
    settings: AccountSettings | None = None,
) -> FakePost:
    """Save a daily post on Facebook and X in the workspace of `owner`, with the queued job of
    each account when it is scheduled."""
    workspace_id = workspace_of(owner)
    accounts = [
        fakes.posts.add_account(workspace_id=workspace_id, network=network, settings=settings)
        for network in (Network.FACEBOOK, Network.X)
    ]
    post = fakes.posts.add_post(
        workspace_id=workspace_id,
        author=owner,
        status=status,
        scheduled_at=scheduled_at,
        accounts=accounts,
        repeat_rule=RepeatRule.DAILY,
        updated_at=START - timedelta(hours=1),
    )
    if status is PostStatus.SCHEDULED and scheduled_at is not None:
        for account in accounts:
            await fakes.auth.jobs.enqueue(
                kind=PUBLISH_TARGET_JOB,
                payload=publish_target_payload(post_id=post.id, account_id=account.id),
                run_at=scheduled_at,
                workspace_id=workspace_id,
            )
    return post


async def move(
    fakes: FakePostServices,
    user: FakeUser,
    post: FakePost,
    *,
    to: datetime = NEW_DATE,
    seen: datetime | None = TOMORROW,
) -> StoredPost:
    """Move a post as `user`."""
    return await move_post(
        caller=caller_of(user),
        post_id=post.id,
        scheduled_at=to,
        seen_scheduled_at=seen,
        services=fakes.services,
    )


async def assert_refused(
    fakes: FakePostServices,
    user: FakeUser,
    post: FakePost,
    *,
    error: type[PostError],
    to: datetime = NEW_DATE,
    seen: datetime | None = TOMORROW,
) -> None:
    """Check that a move is refused, with the post, the jobs and the commits as they were."""
    before = deepcopy((post, fakes.auth.jobs.jobs, fakes.auth.unit_of_work))

    with pytest.raises(error):
        await move(fakes, user, post, to=to, seen=seen)

    assert (post, fakes.auth.jobs.jobs, fakes.auth.unit_of_work) == before


async def assert_not_movable(
    fakes: FakePostServices,
    user: FakeUser,
    post: FakePost,
    refusal: MoveRefusal,
    *,
    seen: datetime | None = TOMORROW,
) -> None:
    """Check that a move is refused for this reason, without any change."""
    await assert_refused(fakes, user, post, error=PostNotMovableError, seen=seen)
    with pytest.raises(PostNotMovableError) as raised:
        await move(fakes, user, post, seen=seen)
    assert raised.value.refusal is refusal


def editor(fakes: FakePostServices, owner: FakeUser, *, requires_review: bool = False) -> FakeUser:
    """Add an editor to the workspace of `owner`."""
    return fakes.add_member(
        email="hugo@maisonlumen.fr",
        workspace_id=workspace_of(owner),
        role=Role.EDITOR,
        requires_review=requires_review,
    )


@pytest.mark.parametrize("status", MOVABLE)
async def test_changes_only_the_date(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    post = await planned_post(fakes, camille, status=status)

    moved = await move(fakes, camille, post)

    assert (moved.scheduled_at, moved.status) == (NEW_DATE, status)
    assert moved.repeat_rule is RepeatRule.DAILY
    assert moved.updated_at == START
    assert fakes.posts.locked == [post.id]
    assert fakes.auth.unit_of_work.commits == 1


async def test_moves_the_queued_jobs_of_the_post_alone(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)
    other = await planned_post(fakes, camille)

    await move(fakes, camille, post)

    dates = [(job.payload["post_id"], job.run_at) for job in fakes.auth.jobs.jobs]
    assert dates == [(str(post.id), NEW_DATE)] * 2 + [(str(other.id), TOMORROW)] * 2
    assert {job.status for job in fakes.auth.jobs.jobs} == {JobStatus.QUEUED}


@pytest.mark.parametrize("status", [PostStatus.DRAFT, PostStatus.CHANGES_REQUESTED])
async def test_lets_an_editor_under_review_move_an_unapproved_post(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    post = await planned_post(fakes, camille, status=status)

    moved = await move(fakes, editor(fakes, camille, requires_review=True), post)

    assert moved.scheduled_at == NEW_DATE


async def test_lets_an_editor_without_review_move_a_scheduled_post(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)

    moved = await move(fakes, editor(fakes, camille), post)

    assert moved.scheduled_at == NEW_DATE


async def test_gives_a_date_to_a_draft_without_one(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille, status=PostStatus.DRAFT, scheduled_at=None)

    moved = await move(fakes, camille, post, seen=None)

    assert moved.scheduled_at == NEW_DATE


@pytest.mark.parametrize("status", [PostStatus.DRAFT, PostStatus.PENDING_REVIEW])
async def test_moves_a_post_not_scheduled_whose_date_has_passed(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    yesterday = START - timedelta(days=1)
    post = await planned_post(fakes, camille, status=status, scheduled_at=yesterday)

    moved = await move(fakes, camille, post, seen=yesterday)

    assert moved.scheduled_at == NEW_DATE


async def test_leaves_a_post_already_at_the_date(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)
    changed_at = post.updated_at

    moved = await move(fakes, camille, post, to=TOMORROW)

    assert (moved.scheduled_at, moved.updated_at) == (TOMORROW, changed_at)
    assert fakes.auth.unit_of_work.commits == 0


@pytest.mark.parametrize(
    ("status", "refusal"),
    [
        (PostStatus.PUBLISHED, MoveRefusal.PUBLISHED),
        (PostStatus.FAILED, MoveRefusal.FAILED),
    ],
)
async def test_refuses_a_post_already_sent(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus, refusal: MoveRefusal
) -> None:
    post = await planned_post(fakes, camille, status=status)

    await assert_not_movable(fakes, camille, post, refusal)


async def test_refuses_an_editor_on_a_post_to_review(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille, status=PostStatus.PENDING_REVIEW)

    await assert_not_movable(fakes, editor(fakes, camille), post, MoveRefusal.ADMIN_ONLY)


@pytest.mark.parametrize("is_asked_by_account", [False, True])
async def test_refuses_an_editor_under_review_on_a_scheduled_post(
    fakes: FakePostServices, camille: FakeUser, is_asked_by_account: bool
) -> None:
    post = await planned_post(
        fakes, camille, settings=AccountSettings(requires_review=is_asked_by_account)
    )
    hugo = editor(fakes, camille, requires_review=not is_asked_by_account)

    await assert_not_movable(fakes, hugo, post, MoveRefusal.REVIEW_REQUIRED)


async def test_refuses_a_scheduled_post_from_its_date_on(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    reached = await planned_post(fakes, camille, scheduled_at=START)
    ahead = await planned_post(fakes, camille, scheduled_at=START + A_MOMENT)

    await assert_not_movable(fakes, camille, reached, MoveRefusal.BEING_SENT, seen=START)
    moved = await move(fakes, camille, ahead, seen=START + A_MOMENT)

    assert moved.scheduled_at == NEW_DATE


async def test_refuses_a_post_that_the_queue_tried(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)
    post.attempts = {post.account_ids[0]: 1}

    await assert_not_movable(fakes, camille, post, MoveRefusal.BEING_SENT)


async def test_refuses_a_post_published_on_one_account_from_its_date_on(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)
    published = post.account_ids[0]
    post.target_statuses = {published: TargetStatus.PUBLISHED}
    post.published_at = {published: TOMORROW}

    await assert_not_movable(fakes, camille, post, MoveRefusal.BEING_SENT)


async def test_moves_a_post_scheduled_again_after_one_account_took_it(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)
    published = post.account_ids[0]
    post.target_statuses = {published: TargetStatus.PUBLISHED}
    post.published_at = {published: TOMORROW - A_MOMENT}
    post.attempts = {published: 1}

    moved = await move(fakes, camille, post)

    assert moved.scheduled_at == NEW_DATE


async def test_refuses_a_post_whose_job_a_dispatcher_holds(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)
    fakes.auth.jobs.held = {fakes.auth.jobs.jobs[1].id}

    await assert_not_movable(fakes, camille, post, MoveRefusal.BEING_SENT)


@pytest.mark.parametrize("seen", [None, TOMORROW - A_MOMENT, NEW_DATE])
async def test_refuses_a_post_moved_since_the_caller_saw_it(
    fakes: FakePostServices, camille: FakeUser, seen: datetime | None
) -> None:
    post = await planned_post(fakes, camille)

    await assert_refused(fakes, camille, post, error=PostChangedError, seen=seen)


@pytest.mark.parametrize("to", [START - timedelta(days=1), START])
async def test_refuses_a_date_not_ahead(
    fakes: FakePostServices, camille: FakeUser, to: datetime
) -> None:
    post = await planned_post(fakes, camille)

    await assert_refused(fakes, camille, post, error=PastMoveDateError, to=to)


async def test_refuses_a_viewer_and_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await planned_post(fakes, camille)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )
    ines = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    await assert_refused(fakes, viewer, post, error=RoleNotAllowedError)
    await assert_refused(fakes, ines, post, error=PostNotFoundError)


async def test_refuses_a_post_that_never_existed(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    with pytest.raises(PostNotFoundError):
        await move_post(
            caller=caller_of(camille),
            post_id=uuid.uuid4(),
            scheduled_at=NEW_DATE,
            seen_scheduled_at=None,
            services=fakes.services,
        )
