"""Tests of the reviews of the posts, on in-memory doubles: submitting a post, approving it or
asking for changes, cancelling that decision, and reading its history."""

from collections.abc import Awaitable, Callable
from dataclasses import replace
from datetime import datetime, timedelta
from itertools import count

import pytest

from fanal.application.emails.messages import (
    SEND_EMAIL_JOB,
    changes_requested_payload,
    post_approved_payload,
)
from fanal.application.posts.approve_post import approve_post
from fanal.application.posts.cancel_decision import cancel_decision
from fanal.application.posts.errors import (
    BlankReviewCommentError,
    DecisionNotCancellableError,
    PostNotFoundError,
    PostNotPendingReviewError,
    PostNotReadyError,
    PostNotSubmittableError,
    ReviewNotRequiredError,
    ReviewRequiredError,
    RoleNotAllowedError,
)
from fanal.application.posts.get_post_history import get_post_history
from fanal.application.posts.ports import PostAuthor, PostChanges, PostEvent, StoredPost
from fanal.application.posts.publish_post_now import publish_post_now
from fanal.application.posts.request_post_changes import request_post_changes
from fanal.application.posts.schedule_post import schedule_post
from fanal.application.posts.submit_post import submit_post
from fanal.application.posts.unschedule_post import unschedule_post
from fanal.application.posts.update_post import update_post
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostEventKind, PostStatus
from fanal.domain.publishing import PublishingIssue, PublishingIssueCode
from fanal.domain.social_accounts import AccountSettings, Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

TOMORROW = START + timedelta(days=1)
"""A planned date ahead of the clock of the doubles."""

SendOut = Callable[..., Awaitable[StoredPost]]
"""`schedule_post` or `publish_post_now`, called with the caller, the post and the services."""

HUGO_EMAIL = "hugo@maisonlumen.fr"
"""Address of Hugo Martin, editor of Maison Lumen whose posts go through a review."""

COMMENT = "Ajoutez le prix des suspensions."
"""What Camille Roux asks Hugo Martin to change."""

NOT_SUBMITTABLE = [
    status
    for status in PostStatus
    if status not in {PostStatus.DRAFT, PostStatus.CHANGES_REQUESTED}
]
"""Statuses of the posts that cannot be submitted."""

NOT_PENDING = [status for status in PostStatus if status is not PostStatus.PENDING_REVIEW]
"""Statuses of the posts that wait for no review."""


@pytest.fixture
def hugo(fakes: FakePostServices, camille: FakeUser) -> FakeUser:
    """Hugo Martin, editor of Maison Lumen whose posts go through a review."""
    return fakes.add_member(
        email=HUGO_EMAIL, workspace_id=workspace_of(camille), role=Role.EDITOR, requires_review=True
    )


def ready_post(
    fakes: FakePostServices,
    owner: FakeUser,
    *,
    status: PostStatus = PostStatus.DRAFT,
    body: str = "Nos nouvelles suspensions arrivent jeudi.",
    scheduled_at: datetime | None = TOMORROW,
    reviewed_networks: frozenset[Network] = frozenset(),
) -> FakePost:
    """Save a post of the workspace of `owner` that may go out, on Facebook and X, whose
    accounts on `reviewed_networks` ask a review of the editors."""
    workspace_id = workspace_of(owner)
    accounts = [
        fakes.posts.add_account(
            workspace_id=workspace_id,
            network=network,
            settings=AccountSettings(requires_review=network in reviewed_networks),
        )
        for network in (Network.FACEBOOK, Network.X)
    ]
    return fakes.posts.add_post(
        workspace_id=workspace_id,
        author=owner,
        title="Nouvelles suspensions",
        body=body,
        status=status,
        scheduled_at=scheduled_at,
        accounts=accounts,
        updated_at=START - timedelta(days=2),
    )


async def submitted_post(fakes: FakePostServices, hugo: FakeUser) -> FakePost:
    """Save a post of Hugo Martin, then submit it, an hour before the clock goes on."""
    post = ready_post(fakes, hugo)
    await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)
    fakes.auth.clock.advance(timedelta(hours=1))
    return post


def member(user: FakeUser) -> PostAuthor:
    """Return a user of the doubles as the member of an event."""
    return PostAuthor(id=user.id, name=user.name)


def sent_emails(fakes: FakePostServices) -> list[dict[str, object]]:
    """Return the payloads of the e-mails queued, in their order."""
    return [job.payload for job in fakes.auth.jobs.jobs if job.kind == SEND_EMAIL_JOB]


# Submitting


@pytest.mark.parametrize("status", [PostStatus.DRAFT, PostStatus.CHANGES_REQUESTED])
async def test_submits_a_post_of_an_editor_whose_posts_go_through_a_review(
    fakes: FakePostServices, hugo: FakeUser, status: PostStatus
) -> None:
    post = ready_post(fakes, hugo, status=status)
    fakes.auth.clock.advance(timedelta(minutes=5))

    submitted = await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert submitted.status is PostStatus.PENDING_REVIEW
    assert submitted.scheduled_at == TOMORROW
    assert submitted.updated_at == START + timedelta(minutes=5)
    assert post.events == [
        PostEvent(
            kind=PostEventKind.SUBMITTED, member=member(hugo), at=START + timedelta(minutes=5)
        )
    ]
    assert fakes.posts.locked == [post.id]
    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize(
    ("role", "requires_review"),
    [(Role.EDITOR, False), (Role.ADMIN, True), (Role.ADMIN, False)],
)
async def test_refuses_a_submission_that_no_review_needs(
    fakes: FakePostServices, camille: FakeUser, role: Role, requires_review: bool
) -> None:
    author = fakes.add_member(
        email="lea@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=role,
        requires_review=requires_review,
    )
    post = ready_post(fakes, author)

    with pytest.raises(ReviewNotRequiredError):
        await submit_post(caller=caller_of(author), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.DRAFT
    assert post.events == []
    assert fakes.auth.unit_of_work.commits == 0


async def test_submits_a_post_of_an_editor_on_an_account_that_asks_a_review(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    editor = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )
    post = ready_post(fakes, editor, reviewed_networks=frozenset({Network.X}))

    submitted = await submit_post(
        caller=caller_of(editor), post_id=post.id, services=fakes.services
    )

    assert submitted.status is PostStatus.PENDING_REVIEW
    assert [event.kind for event in post.events] == [PostEventKind.SUBMITTED]


async def test_submits_again_a_post_sent_back_whose_accounts_ask_no_review_any_more(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    editor = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )
    post = ready_post(fakes, editor, status=PostStatus.CHANGES_REQUESTED)

    submitted = await submit_post(
        caller=caller_of(editor), post_id=post.id, services=fakes.services
    )

    assert submitted.status is PostStatus.PENDING_REVIEW


async def test_refuses_a_submission_of_an_admin_on_an_account_that_asks_a_review(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = ready_post(fakes, camille, reviewed_networks=frozenset({Network.FACEBOOK}))

    with pytest.raises(ReviewNotRequiredError):
        await submit_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.DRAFT


async def test_refuses_a_submission_of_a_viewer(fakes: FakePostServices, camille: FakeUser) -> None:
    viewer = fakes.add_member(
        email="ines@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )
    post = ready_post(fakes, camille)

    with pytest.raises(RoleNotAllowedError):
        await submit_post(caller=caller_of(viewer), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize("status", NOT_SUBMITTABLE)
async def test_refuses_to_submit_a_post_that_left_the_drafts(
    fakes: FakePostServices, hugo: FakeUser, status: PostStatus
) -> None:
    post = ready_post(fakes, hugo, status=status)

    with pytest.raises(PostNotSubmittableError) as raised:
        await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert raised.value.status is status
    assert post.status is status
    assert post.events == []


@pytest.mark.parametrize(
    ("body", "scheduled_at", "issues"),
    [
        ("", TOMORROW, [PublishingIssue(PublishingIssueCode.NO_TEXT, message_index=0)]),
        ("Texte", None, [PublishingIssue(PublishingIssueCode.NO_DATE)]),
        ("Texte", START, [PublishingIssue(PublishingIssueCode.PAST_DATE)]),
        ("Texte", START - timedelta(minutes=1), [PublishingIssue(PublishingIssueCode.PAST_DATE)]),
    ],
)
async def test_refuses_to_submit_a_post_that_cannot_go_out(
    fakes: FakePostServices,
    hugo: FakeUser,
    body: str,
    scheduled_at: datetime | None,
    issues: list[PublishingIssue],
) -> None:
    post = ready_post(fakes, hugo, body=body, scheduled_at=scheduled_at)

    with pytest.raises(PostNotReadyError) as raised:
        await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert list(raised.value.issues) == issues
    assert post.status is PostStatus.DRAFT
    assert post.events == []
    assert fakes.auth.unit_of_work.commits == 0


async def test_submits_a_post_planned_a_minute_ahead(
    fakes: FakePostServices, hugo: FakeUser
) -> None:
    post = ready_post(fakes, hugo, scheduled_at=START + timedelta(minutes=1))

    submitted = await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert submitted.status is PostStatus.PENDING_REVIEW


async def test_finds_no_post_of_another_workspace_to_submit(
    fakes: FakePostServices, hugo: FakeUser
) -> None:
    stranger = fakes.auth.accounts.add_user(email="nina@atelier-nord.fr")
    post = ready_post(fakes, stranger)

    with pytest.raises(PostNotFoundError):
        await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.DRAFT


@pytest.mark.parametrize("action", [schedule_post, publish_post_now], ids=["schedule", "now"])
async def test_refuses_to_schedule_a_post_of_an_editor_whose_posts_go_through_a_review(
    fakes: FakePostServices, hugo: FakeUser, action: SendOut
) -> None:
    post = ready_post(fakes, hugo)

    with pytest.raises(ReviewRequiredError):
        await action(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.DRAFT
    assert fakes.auth.jobs.jobs == []


@pytest.mark.parametrize("action", [schedule_post, publish_post_now], ids=["schedule", "now"])
async def test_refuses_to_send_out_a_post_of_an_editor_on_an_account_that_asks_a_review(
    fakes: FakePostServices, camille: FakeUser, action: SendOut
) -> None:
    editor = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )
    post = ready_post(fakes, editor, reviewed_networks=frozenset({Network.FACEBOOK}))

    with pytest.raises(ReviewRequiredError):
        await action(caller=caller_of(editor), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.DRAFT
    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.unit_of_work.commits == 0


@pytest.mark.parametrize("action", [schedule_post, publish_post_now], ids=["schedule", "now"])
async def test_lets_an_admin_send_out_a_post_on_an_account_that_asks_a_review(
    fakes: FakePostServices, camille: FakeUser, action: SendOut
) -> None:
    post = ready_post(fakes, camille, reviewed_networks=frozenset({Network.FACEBOOK, Network.X}))

    sent = await action(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert sent.status is PostStatus.SCHEDULED


async def test_schedules_a_post_of_an_editor_without_a_review(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    editor = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )
    post = ready_post(fakes, editor)

    scheduled = await schedule_post(
        caller=caller_of(editor), post_id=post.id, services=fakes.services
    )

    assert scheduled.status is PostStatus.SCHEDULED


# Approving


async def test_approves_a_submitted_post_which_is_scheduled_and_tells_its_author(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)

    approved = await approve_post(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert approved.status is PostStatus.SCHEDULED
    assert approved.scheduled_at == TOMORROW
    assert post.events[-1] == PostEvent(
        kind=PostEventKind.APPROVED, member=member(camille), at=START + timedelta(hours=1)
    )
    publish_jobs = [job for job in fakes.auth.jobs.jobs if job.kind == PUBLISH_TARGET_JOB]
    assert [job.run_at for job in publish_jobs] == [TOMORROW, TOMORROW]
    assert sent_emails(fakes) == [
        post_approved_payload(
            to=HUGO_EMAIL,
            recipient_id=hugo.id,
            name="Hugo Martin",
            reviewer="Camille Roux",
            reviewer_id=camille.id,
            workspace="Maison Lumen",
            post_id=post.id,
            post_name="Nouvelles suspensions",
        )
    ]
    assert {job.workspace_id for job in fakes.auth.jobs.jobs} == {workspace_of(camille)}
    assert fakes.auth.unit_of_work.commits == 2


async def test_keeps_the_comment_of_an_approval_and_sends_it_to_the_author(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)

    await approve_post(
        caller=caller_of(camille),
        post_id=post.id,
        comment="  Parfait, merci Hugo.\n",
        services=fakes.services,
    )

    assert post.events[-1].comment == "Parfait, merci Hugo."
    assert sent_emails(fakes) == [
        post_approved_payload(
            to=HUGO_EMAIL,
            recipient_id=hugo.id,
            name="Hugo Martin",
            reviewer="Camille Roux",
            reviewer_id=camille.id,
            workspace="Maison Lumen",
            post_id=post.id,
            post_name="Nouvelles suspensions",
            comment="Parfait, merci Hugo.",
        )
    ]


@pytest.mark.parametrize("comment", ["", "  \n "])
async def test_approves_with_a_blank_comment_as_without_one(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser, comment: str
) -> None:
    post = await submitted_post(fakes, hugo)

    approved = await approve_post(
        caller=caller_of(camille), post_id=post.id, comment=comment, services=fakes.services
    )

    assert approved.status is PostStatus.SCHEDULED
    assert post.events[-1].comment is None
    assert "comment" not in sent_emails(fakes)[0]


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_refuses_a_review_of_a_member_who_is_not_an_admin(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser, role: Role
) -> None:
    post = await submitted_post(fakes, hugo)
    other = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(RoleNotAllowedError):
        await approve_post(caller=caller_of(other), post_id=post.id, services=fakes.services)
    with pytest.raises(RoleNotAllowedError):
        await request_post_changes(
            caller=caller_of(other), post_id=post.id, comment=COMMENT, services=fakes.services
        )

    assert post.status is PostStatus.PENDING_REVIEW
    assert [event.kind for event in post.events] == [PostEventKind.SUBMITTED]


@pytest.mark.parametrize("status", NOT_PENDING)
async def test_refuses_to_review_a_post_that_waits_for_none(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    post = ready_post(fakes, camille, status=status)

    with pytest.raises(PostNotPendingReviewError) as approving:
        await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    with pytest.raises(PostNotPendingReviewError) as asking:
        await request_post_changes(
            caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
        )

    assert approving.value.status is status
    assert asking.value.status is status
    assert post.status is status
    assert post.events == []


async def test_refuses_to_approve_a_post_whose_date_passed_meanwhile(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)
    fakes.auth.clock.advance(timedelta(days=1))

    with pytest.raises(PostNotReadyError) as raised:
        await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert list(raised.value.issues) == [PublishingIssue(PublishingIssueCode.PAST_DATE)]
    assert post.status is PostStatus.PENDING_REVIEW
    assert [event.kind for event in post.events] == [PostEventKind.SUBMITTED]
    assert fakes.auth.jobs.jobs == []


async def test_finds_no_post_of_another_workspace_to_review(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    stranger = fakes.auth.accounts.add_user(email="nina@atelier-nord.fr")
    post = ready_post(fakes, stranger, status=PostStatus.PENDING_REVIEW)

    with pytest.raises(PostNotFoundError):
        await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    with pytest.raises(PostNotFoundError):
        await request_post_changes(
            caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
        )

    assert post.status is PostStatus.PENDING_REVIEW


async def test_tells_the_member_who_submitted_last_rather_than_the_author(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    lea = fakes.add_member(
        email="lea@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=Role.EDITOR,
        name="Léa Moreau",
        requires_review=True,
    )
    post = await submitted_post(fakes, hugo)
    await request_post_changes(
        caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
    )
    await submit_post(caller=caller_of(lea), post_id=post.id, services=fakes.services)

    await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert [(payload["template"], payload["to"]) for payload in sent_emails(fakes)] == [
        ("changes_requested", HUGO_EMAIL),
        ("post_approved", "lea@maisonlumen.fr"),
    ]


async def test_tells_the_author_of_a_post_submitted_without_a_trace(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = ready_post(fakes, hugo, status=PostStatus.PENDING_REVIEW)

    await request_post_changes(
        caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
    )

    assert [payload["to"] for payload in sent_emails(fakes)] == [HUGO_EMAIL]


async def test_tells_nobody_who_left_or_who_decides_themselves(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    left = await submitted_post(fakes, hugo)
    hugo.workspaces.clear()
    own = ready_post(fakes, camille, status=PostStatus.PENDING_REVIEW)
    own_sent_back = ready_post(fakes, camille, status=PostStatus.PENDING_REVIEW)
    orphan = ready_post(fakes, camille, status=PostStatus.PENDING_REVIEW)
    orphan.author = None

    await approve_post(caller=caller_of(camille), post_id=left.id, services=fakes.services)
    await approve_post(caller=caller_of(camille), post_id=own.id, services=fakes.services)
    await request_post_changes(
        caller=caller_of(camille),
        post_id=own_sent_back.id,
        comment=COMMENT,
        services=fakes.services,
    )
    await request_post_changes(
        caller=caller_of(camille), post_id=orphan.id, comment=COMMENT, services=fakes.services
    )

    assert sent_emails(fakes) == []
    assert [post.status for post in (left, own, own_sent_back, orphan)] == [
        PostStatus.SCHEDULED,
        PostStatus.SCHEDULED,
        PostStatus.CHANGES_REQUESTED,
        PostStatus.CHANGES_REQUESTED,
    ]


@pytest.mark.parametrize("decide", ["approve", "request-changes"])
async def test_tells_nobody_who_moved_to_another_workspace(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser, decide: str
) -> None:
    post = await submitted_post(fakes, hugo)
    stranger = fakes.auth.accounts.add_user(email="nina@atelier-nord.fr", workspace="Atelier Nord")
    hugo.workspaces[:] = stranger.workspaces

    if decide == "approve":
        await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    else:
        await request_post_changes(
            caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
        )

    assert sent_emails(fakes) == []


async def test_tells_nobody_whose_account_is_gone(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)
    del fakes.auth.accounts.users[HUGO_EMAIL]

    await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert sent_emails(fakes) == []


# Asking for changes


async def test_sends_a_submitted_post_back_with_the_comment_of_the_admin(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)

    sent_back = await request_post_changes(
        caller=caller_of(camille),
        post_id=post.id,
        comment=f"  {COMMENT}\n",
        services=fakes.services,
    )

    assert sent_back.status is PostStatus.CHANGES_REQUESTED
    assert sent_back.updated_at == START + timedelta(hours=1)
    assert post.events[-1] == PostEvent(
        kind=PostEventKind.CHANGES_REQUESTED,
        member=member(camille),
        at=START + timedelta(hours=1),
        comment=COMMENT,
    )
    assert sent_emails(fakes) == [
        changes_requested_payload(
            to=HUGO_EMAIL,
            recipient_id=hugo.id,
            name="Hugo Martin",
            reviewer="Camille Roux",
            reviewer_id=camille.id,
            workspace="Maison Lumen",
            post_id=post.id,
            post_name="Nouvelles suspensions",
            comment=COMMENT,
        )
    ]
    assert [job.kind for job in fakes.auth.jobs.jobs] == [SEND_EMAIL_JOB]
    assert fakes.auth.unit_of_work.commits == 2


@pytest.mark.parametrize("comment", ["", "   ", "\n\t"])
async def test_refuses_a_request_of_changes_without_a_comment(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser, comment: str
) -> None:
    post = await submitted_post(fakes, hugo)

    with pytest.raises(BlankReviewCommentError):
        await request_post_changes(
            caller=caller_of(camille), post_id=post.id, comment=comment, services=fakes.services
        )

    assert post.status is PostStatus.PENDING_REVIEW
    assert [event.kind for event in post.events] == [PostEventKind.SUBMITTED]
    assert sent_emails(fakes) == []


async def test_lets_the_author_submit_again_once_changes_were_asked(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)
    await request_post_changes(
        caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
    )

    submitted = await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    assert submitted.status is PostStatus.PENDING_REVIEW


# Cancelling a decision


async def approved_post(fakes: FakePostServices, camille: FakeUser, hugo: FakeUser) -> FakePost:
    """Save a post of Hugo Martin, submitted then approved by Camille Roux an hour later."""
    post = await submitted_post(fakes, hugo)
    await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    return post


async def sent_back_post(fakes: FakePostServices, camille: FakeUser, hugo: FakeUser) -> FakePost:
    """Save a post of Hugo Martin, submitted then sent back by Camille Roux an hour later."""
    post = await submitted_post(fakes, hugo)
    await request_post_changes(
        caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
    )
    return post


async def test_cancels_an_approval_which_leaves_the_queue(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    fakes.auth.clock.advance(timedelta(minutes=2))

    cancelled = await cancel_decision(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert cancelled.status is PostStatus.PENDING_REVIEW
    assert cancelled.scheduled_at == TOMORROW
    assert cancelled.updated_at == START + timedelta(hours=1, minutes=2)
    assert [event.kind for event in post.events] == [PostEventKind.SUBMITTED]
    assert post.reviews == []
    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.unit_of_work.commits == 3


async def test_cancels_a_request_of_changes(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await sent_back_post(fakes, camille, hugo)

    cancelled = await cancel_decision(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert cancelled.status is PostStatus.PENDING_REVIEW
    assert [event.kind for event in post.events] == [PostEventKind.SUBMITTED]
    assert fakes.auth.jobs.jobs == []


async def test_lets_the_admin_decide_again_once_cancelled(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    sent_back = await request_post_changes(
        caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
    )

    assert sent_back.status is PostStatus.CHANGES_REQUESTED
    assert [event.kind for event in post.events] == [
        PostEventKind.SUBMITTED,
        PostEventKind.CHANGES_REQUESTED,
    ]
    assert [job.kind for job in fakes.auth.jobs.jobs] == [SEND_EMAIL_JOB]


async def test_cancels_an_approval_even_when_the_clock_moves_while_approving(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser, monkeypatch: pytest.MonkeyPatch
) -> None:
    post = await submitted_post(fakes, hugo)
    clock = fakes.auth.clock
    ticks = count()
    monkeypatch.setattr(clock, "now", lambda: clock.current + timedelta(microseconds=next(ticks)))
    await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    cancelled = await cancel_decision(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert cancelled.status is PostStatus.PENDING_REVIEW


async def test_keeps_an_e_mail_of_the_decision_already_sent(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    [email] = [job for job in fakes.auth.jobs.jobs if job.kind == SEND_EMAIL_JOB]
    email.status = JobStatus.DONE

    await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert fakes.auth.jobs.jobs == [email]


async def test_leaves_the_jobs_of_the_other_posts(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    other = await approved_post(fakes, camille, hugo)
    kept = list(fakes.auth.jobs.jobs)
    post = await approved_post(fakes, camille, hugo)

    await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert fakes.auth.jobs.jobs == kept
    assert other.status is PostStatus.SCHEDULED


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_refuses_a_cancellation_of_a_member_who_is_not_an_admin(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser, role: Role
) -> None:
    post = await approved_post(fakes, camille, hugo)
    member_of_the_team = fakes.add_member(
        email="ines@maisonlumen.fr", workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(RoleNotAllowedError):
        await cancel_decision(
            caller=caller_of(member_of_the_team), post_id=post.id, services=fakes.services
        )

    assert post.status is PostStatus.SCHEDULED


async def test_refuses_to_cancel_the_decision_of_another_admin(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    paul = fakes.add_member(
        email="paul@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.ADMIN
    )

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(paul), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.SCHEDULED
    assert len(post.reviews) == 1
    assert len([job for job in fakes.auth.jobs.jobs if job.kind == PUBLISH_TARGET_JOB]) == 2


@pytest.mark.parametrize("status", [PostStatus.DRAFT, PostStatus.SCHEDULED])
async def test_refuses_to_cancel_on_a_post_never_decided(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    post = ready_post(fakes, camille, status=status)

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert post.status is status


async def test_refuses_to_cancel_on_a_post_that_waits_for_a_review(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)


async def test_refuses_to_cancel_once_the_author_changed_the_post(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await sent_back_post(fakes, camille, hugo)
    fakes.auth.clock.advance(timedelta(minutes=1))
    await update_post(
        caller=caller_of(hugo),
        post_id=post.id,
        changes=PostChanges(body="Nos suspensions arrivent jeudi, à 120 €."),
        services=fakes.services,
    )

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.CHANGES_REQUESTED


async def test_refuses_to_cancel_once_the_author_submitted_again(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await sent_back_post(fakes, camille, hugo)
    fakes.auth.clock.advance(timedelta(minutes=1))
    await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert [event.kind for event in post.events] == [
        PostEventKind.SUBMITTED,
        PostEventKind.CHANGES_REQUESTED,
        PostEventKind.SUBMITTED,
    ]


async def test_refuses_to_cancel_an_approval_once_unscheduled_and_scheduled_again(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    fakes.auth.clock.advance(timedelta(minutes=1))
    await unschedule_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    fakes.auth.clock.advance(timedelta(minutes=1))
    await schedule_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.SCHEDULED


@pytest.mark.parametrize(
    ("before_date", "is_cancelled"),
    [(timedelta(seconds=1), True), (timedelta(0), False), (-timedelta(minutes=5), False)],
)
async def test_cancels_an_approval_only_before_its_date(
    fakes: FakePostServices,
    camille: FakeUser,
    hugo: FakeUser,
    before_date: timedelta,
    is_cancelled: bool,
) -> None:
    post = await approved_post(fakes, camille, hugo)
    fakes.auth.clock.current = TOMORROW - before_date

    if is_cancelled:
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    else:
        with pytest.raises(DecisionNotCancellableError):
            await cancel_decision(
                caller=caller_of(camille), post_id=post.id, services=fakes.services
            )

    expected = PostStatus.PENDING_REVIEW if is_cancelled else PostStatus.SCHEDULED
    assert post.status is expected


async def test_refuses_to_cancel_twice_even_with_an_earlier_decision(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await sent_back_post(fakes, camille, hugo)
    fakes.auth.clock.advance(timedelta(minutes=1))
    await submit_post(caller=caller_of(hugo), post_id=post.id, services=fakes.services)
    fakes.auth.clock.advance(timedelta(minutes=1))
    await approve_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.PENDING_REVIEW
    assert [event.kind for event in post.events] == [
        PostEventKind.SUBMITTED,
        PostEventKind.CHANGES_REQUESTED,
        PostEventKind.SUBMITTED,
    ]


async def test_refuses_to_cancel_once_the_admin_deleted_their_account(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    [review] = post.reviews
    post.reviews = [replace(review, reviewer_id=None)]

    with pytest.raises(DecisionNotCancellableError):
        await cancel_decision(caller=caller_of(camille), post_id=post.id, services=fakes.services)


async def test_finds_no_post_of_another_workspace_to_cancel(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    stranger = fakes.auth.accounts.add_user(email="nina@atelier-nord.fr")

    with pytest.raises(PostNotFoundError):
        await cancel_decision(caller=caller_of(stranger), post_id=post.id, services=fakes.services)

    assert post.status is PostStatus.SCHEDULED


# History


async def test_tells_the_history_of_a_post_the_latest_event_first(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await submitted_post(fakes, hugo)
    await request_post_changes(
        caller=caller_of(camille), post_id=post.id, comment=COMMENT, services=fakes.services
    )
    viewer = fakes.add_member(
        email="ines@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    history = await get_post_history(
        caller=caller_of(viewer), post_id=post.id, services=fakes.services
    )

    assert history.events == [
        PostEvent(
            kind=PostEventKind.CHANGES_REQUESTED,
            member=member(camille),
            at=START + timedelta(hours=1),
            comment=COMMENT,
        ),
        PostEvent(kind=PostEventKind.SUBMITTED, member=member(hugo), at=START),
        PostEvent(kind=PostEventKind.CREATED, member=member(hugo), at=START - timedelta(days=2)),
    ]
    assert history.can_cancel_decision is False


async def test_tells_the_history_of_a_draft_and_of_a_post_without_author(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = ready_post(fakes, camille)
    post.author = None

    history = await get_post_history(
        caller=caller_of(camille), post_id=post.id, services=fakes.services
    )

    assert history.events == [
        PostEvent(kind=PostEventKind.CREATED, member=None, at=START - timedelta(days=2))
    ]
    assert history.can_cancel_decision is False


async def test_offers_the_admin_who_decided_to_cancel_their_decision(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    approved = await approved_post(fakes, camille, hugo)
    sent_back = await sent_back_post(fakes, camille, hugo)

    for post in (approved, sent_back):
        history = await get_post_history(
            caller=caller_of(camille), post_id=post.id, services=fakes.services
        )
        assert history.can_cancel_decision is True


async def test_offers_no_cancellation_to_the_other_members(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    post = await approved_post(fakes, camille, hugo)
    paul = fakes.add_member(
        email="paul@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.ADMIN
    )

    for caller in (paul, hugo):
        history = await get_post_history(
            caller=caller_of(caller), post_id=post.id, services=fakes.services
        )
        assert history.can_cancel_decision is False


async def test_offers_no_cancellation_once_the_post_moved(
    fakes: FakePostServices, camille: FakeUser, hugo: FakeUser
) -> None:
    sent_back = await sent_back_post(fakes, camille, hugo)
    fakes.auth.clock.advance(timedelta(minutes=1))
    await update_post(
        caller=caller_of(hugo),
        post_id=sent_back.id,
        changes=PostChanges(body="Nos suspensions arrivent jeudi, à 120 €."),
        services=fakes.services,
    )
    approved = await approved_post(fakes, camille, hugo)
    fakes.auth.clock.advance(timedelta(days=2))

    for post in (sent_back, approved):
        history = await get_post_history(
            caller=caller_of(camille), post_id=post.id, services=fakes.services
        )
        assert history.can_cancel_decision is False


async def test_finds_no_history_of_a_post_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    stranger = fakes.auth.accounts.add_user(email="nina@atelier-nord.fr")
    post = ready_post(fakes, stranger)

    with pytest.raises(PostNotFoundError):
        await get_post_history(caller=caller_of(camille), post_id=post.id, services=fakes.services)
