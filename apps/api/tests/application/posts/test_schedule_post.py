"""Tests of the scheduling of a draft and of its publication at once, on in-memory doubles."""

import uuid
from collections.abc import Awaitable, Callable
from datetime import datetime, timedelta

import pytest

from fanal.application.auth.ports import AccessClaims
from fanal.application.media.ports import StoredMedia
from fanal.application.posts.errors import (
    PostNotFoundError,
    PostNotReadyError,
    PostNotSchedulableError,
    RoleNotAllowedError,
)
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.posts.publish_post_now import publish_post_now
from fanal.application.posts.schedule_post import schedule_post
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.networks import TEXT_LIMITS
from fanal.domain.posts import PostStatus, RepeatRule
from fanal.domain.publishing import PublishingIssue, PublishingIssueCode
from fanal.domain.social_accounts import AccountSettings, Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeJob, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

Action = Callable[..., Awaitable[StoredPost]]
"""`schedule_post` or `publish_post_now`, called with the caller, the post and the services."""

ACTIONS = [pytest.param(schedule_post, id="schedule"), pytest.param(publish_post_now, id="now")]
"""Both ways for a draft to go out."""

TOMORROW = START + timedelta(days=1)
"""A planned date ahead of the clock of the doubles."""

NOT_SCHEDULABLE = [status for status in PostStatus if status is not PostStatus.DRAFT]
"""Statuses of the posts that cannot go out this way."""


async def run(
    action: Action, *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Run an action on a post, as its route does."""
    return await action(caller=caller, post_id=post_id, services=services)


def queued_targets(jobs: list[FakeJob]) -> list[tuple[str, dict[str, object], datetime]]:
    """Return the kind, the payload and the time of each queued job, in their order."""
    return [(job.kind, job.payload, job.run_at) for job in jobs]


def ready_draft(
    fakes: FakePostServices,
    owner: FakeUser,
    *,
    body: str = "Nos suspensions arrivent jeudi.",
    networks: tuple[Network, ...] = (Network.FACEBOOK, Network.X),
    scheduled_at: datetime | None = TOMORROW,
    status: PostStatus = PostStatus.DRAFT,
    thread: tuple[str, ...] = (),
    media: tuple[StoredMedia, ...] = (),
) -> FakePost:
    """Save a draft that may go out, with an account per network."""
    workspace_id = workspace_of(owner)
    accounts = [
        fakes.posts.add_account(workspace_id=workspace_id, network=network) for network in networks
    ]
    return fakes.posts.add_post(
        workspace_id=workspace_id,
        author=owner,
        body=body,
        status=status,
        scheduled_at=scheduled_at,
        accounts=accounts,
        thread=thread,
        media=media,
        repeat_rule=RepeatRule.DAILY,
        updated_at=START - timedelta(hours=1),
    )


async def test_schedules_a_draft_for_its_planned_date(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = ready_draft(fakes, camille)
    fakes.auth.clock.advance(timedelta(minutes=5))

    scheduled = await schedule_post(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert scheduled.status is PostStatus.SCHEDULED
    assert scheduled.scheduled_at == TOMORROW
    assert scheduled.repeat_rule is RepeatRule.DAILY
    assert scheduled.updated_at == START + timedelta(minutes=5)
    assert fakes.posts.locked == [post.id]
    assert queued_targets(fakes.auth.jobs.jobs) == [
        (
            PUBLISH_TARGET_JOB,
            publish_target_payload(post_id=post.id, account_id=target.account_id),
            TOMORROW,
        )
        for target in scheduled.targets
    ]
    assert {job.workspace_id for job in fakes.auth.jobs.jobs} == {workspace_of(camille)}
    assert fakes.auth.unit_of_work.commits == 1


async def test_publishes_a_draft_now_whatever_its_planned_date(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = ready_draft(fakes, camille, scheduled_at=None)
    fakes.auth.clock.advance(timedelta(minutes=5))

    published = await publish_post_now(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert published.status is PostStatus.SCHEDULED
    assert published.scheduled_at == START + timedelta(minutes=5)
    assert published.repeat_rule is RepeatRule.DAILY
    assert [job.run_at for job in fakes.auth.jobs.jobs] == [START + timedelta(minutes=5)] * 2
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize("scheduled_at", [None, START - timedelta(days=2), START])
async def test_publishing_now_ignores_a_missing_or_past_date(
    fakes: FakePostServices, camille: FakeUser, scheduled_at: datetime | None
) -> None:
    post = ready_draft(fakes, camille, scheduled_at=scheduled_at)

    published = await publish_post_now(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert published.scheduled_at == START


@pytest.mark.parametrize("action", ACTIONS)
async def test_an_editor_sends_a_draft_of_the_team(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    post = ready_draft(fakes, camille)
    editor = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )

    sent = await run(action, caller=caller_of(editor), post_id=post.id, services=fakes.services)

    assert sent.status is PostStatus.SCHEDULED


@pytest.mark.parametrize("action", ACTIONS)
async def test_refuses_a_viewer(fakes: FakePostServices, camille: FakeUser, action: Action) -> None:
    post = ready_draft(fakes, camille)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    with pytest.raises(RoleNotAllowedError):
        await run(action, caller=caller_of(viewer), post_id=post.id, services=fakes.services)
    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize("action", ACTIONS)
@pytest.mark.parametrize("status", NOT_SCHEDULABLE)
async def test_refuses_a_post_that_is_not_a_draft(
    fakes: FakePostServices, camille: FakeUser, action: Action, status: PostStatus
) -> None:
    post = ready_draft(fakes, camille, status=status)

    with pytest.raises(PostNotSchedulableError) as refused:
        await run(action, caller=caller_of(camille), post_id=post.id, services=fakes.services)
    assert refused.value.status is status
    assert post.status is status
    assert fakes.auth.unit_of_work.commits == 0


@pytest.mark.parametrize("action", ACTIONS)
async def test_hides_a_post_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    post = ready_draft(fakes, camille)
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    with pytest.raises(PostNotFoundError):
        await run(action, caller=caller_of(other), post_id=post.id, services=fakes.services)
    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize("action", ACTIONS)
async def test_refuses_an_unknown_post(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    with pytest.raises(PostNotFoundError):
        await run(action, caller=caller_of(camille), post_id=uuid.uuid4(), services=fakes.services)


@pytest.mark.parametrize("action", ACTIONS)
async def test_tells_everything_an_empty_draft_lacks(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    post = ready_draft(fakes, camille, body="  ", networks=())

    with pytest.raises(PostNotReadyError) as refused:
        await run(action, caller=caller_of(camille), post_id=post.id, services=fakes.services)

    codes = [issue.code for issue in refused.value.issues]
    assert codes[:2] == [PublishingIssueCode.NO_TEXT, PublishingIssueCode.NO_ACCOUNT]
    assert post.status is PostStatus.DRAFT
    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.unit_of_work.commits == 0


@pytest.mark.parametrize("action", ACTIONS)
async def test_refuses_a_text_too_long_for_a_network(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    body = "a" * (TEXT_LIMITS[Network.X] + 5)
    post = ready_draft(fakes, camille, body=body, networks=(Network.LINKEDIN, Network.X))

    with pytest.raises(PostNotReadyError) as refused:
        await run(action, caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert refused.value.issues == (
        PublishingIssue(
            code=PublishingIssueCode.TOO_LONG, message_index=0, network=Network.X, excess=5
        ),
    )
    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize("action", ACTIONS)
async def test_counts_the_signature_of_an_account_in_the_limit_of_its_network(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    workspace_id = workspace_of(camille)
    signed = fakes.posts.add_account(
        workspace_id=workspace_id,
        network=Network.X,
        settings=AccountSettings(signature="Maison Lumen"),
    )
    body = "a" * (TEXT_LIMITS[Network.X] - len("Maison Lumen") - 1)
    post = fakes.posts.add_post(
        workspace_id=workspace_id,
        author=camille,
        body=body,
        status=PostStatus.DRAFT,
        scheduled_at=TOMORROW,
        accounts=[signed],
        updated_at=START,
    )

    with pytest.raises(PostNotReadyError) as refused:
        await run(action, caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert refused.value.issues == (
        PublishingIssue(
            code=PublishingIssueCode.TOO_LONG, message_index=0, network=Network.X, excess=1
        ),
    )
    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize("action", ACTIONS)
async def test_checks_the_messages_of_a_thread(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    thread = ("Étape 2", "a" * (TEXT_LIMITS[Network.X] + 1))
    post = ready_draft(fakes, camille, networks=(Network.X,), thread=thread)

    with pytest.raises(PostNotReadyError) as refused:
        await run(action, caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert [issue.message_index for issue in refused.value.issues] == [2]


async def test_scheduling_needs_a_planned_date(fakes: FakePostServices, camille: FakeUser) -> None:
    post = ready_draft(fakes, camille, scheduled_at=None)

    with pytest.raises(PostNotReadyError) as refused:
        await schedule_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert refused.value.issues == (PublishingIssue(code=PublishingIssueCode.NO_DATE),)
    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize(
    "scheduled_at", [START, START - timedelta(seconds=1), START - timedelta(days=30)]
)
async def test_scheduling_needs_a_date_ahead(
    fakes: FakePostServices, camille: FakeUser, scheduled_at: datetime
) -> None:
    post = ready_draft(fakes, camille, scheduled_at=scheduled_at)

    with pytest.raises(PostNotReadyError) as refused:
        await schedule_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert refused.value.issues == (PublishingIssue(code=PublishingIssueCode.PAST_DATE),)


async def test_tells_the_missing_date_after_the_content(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = ready_draft(fakes, camille, body="", scheduled_at=None)

    with pytest.raises(PostNotReadyError) as refused:
        await schedule_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert [issue.code for issue in refused.value.issues] == [
        PublishingIssueCode.NO_TEXT,
        PublishingIssueCode.NO_DATE,
    ]


async def test_a_date_one_second_ahead_may_be_scheduled(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = ready_draft(fakes, camille, scheduled_at=START + timedelta(seconds=1))

    scheduled = await schedule_post(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert scheduled.status is PostStatus.SCHEDULED


@pytest.mark.parametrize("action", ACTIONS)
async def test_refuses_an_image_without_description(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    workspace_id = workspace_of(camille)
    media = (
        fakes.posts.add_media(workspace_id=workspace_id, alt_text="Suspension ambrée allumée"),
        fakes.posts.add_media(workspace_id=workspace_id, mime_type="video/mp4"),
        fakes.posts.add_media(workspace_id=workspace_id, alt_text="  "),
    )
    post = ready_draft(fakes, camille, media=media)

    with pytest.raises(PostNotReadyError) as refused:
        await run(action, caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert refused.value.issues == (
        PublishingIssue(code=PublishingIssueCode.NO_ALT_TEXT, media_index=2),
    )
    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize("action", ACTIONS)
async def test_sends_a_post_whose_images_are_described(
    fakes: FakePostServices, camille: FakeUser, action: Action
) -> None:
    workspace_id = workspace_of(camille)
    media = (
        fakes.posts.add_media(workspace_id=workspace_id, alt_text="Suspension ambrée allumée"),
        fakes.posts.add_media(workspace_id=workspace_id, mime_type="video/quicktime"),
    )
    post = ready_draft(fakes, camille, media=media)

    sent = await run(action, caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert sent.status is PostStatus.SCHEDULED
    assert sent.media == media
