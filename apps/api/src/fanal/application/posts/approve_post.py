"""Approving a submitted post, which schedules it."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.emails.messages import SEND_EMAIL_JOB, name_post, post_approved_payload
from fanal.application.posts.errors import PostNotReadyError
from fanal.application.posts.members import find_reviewer
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.posts.reviews import find_pending_post, find_submitter
from fanal.application.posts.scheduling import post_content_issues, save_schedule
from fanal.domain.posts import ReviewDecision, normalize_review_comment
from fanal.domain.publishing import date_issue


async def approve_post(
    *,
    caller: AccessClaims,
    post_id: uuid.UUID,
    services: PostServices,
    comment: str | None = None,
) -> StoredPost:
    """Approve a post of the workspace of the caller that waits for a review, schedule it for its
    planned date, and return it.

    The decision and its optional comment, kept trimmed, a blank one as none, are kept for the
    history of the post, and the member who submitted it receives an e-mail that quotes the
    comment, unless they are the admin who approves. The post is checked as a scheduled post
    is: when its date has passed meanwhile, nothing changes, and the admin asks for changes.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is not an admin.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotPendingReviewError: When the post waits for no review.
        PostNotReadyError: When the post has no text, no account, no date ahead, a text too
            long for one of its networks, or an image without description.
    """
    reviewer = await find_reviewer(caller=caller, services=services)
    text = normalize_review_comment(comment) if comment is not None else None
    workspace_id = reviewer.workspace_id
    post = await find_pending_post(workspace_id=workspace_id, post_id=post_id, services=services)
    now = services.clock.now()
    issues = post_content_issues(post)
    scheduled_at = post.scheduled_at
    missing_date = date_issue(scheduled_at=scheduled_at, now=now)
    if missing_date is not None:
        issues.append(missing_date)
    if scheduled_at is None or issues:
        raise PostNotReadyError(issues)

    await services.posts.save_review(
        workspace_id=workspace_id,
        post_id=post_id,
        reviewer_id=reviewer.user_id,
        decision=ReviewDecision.APPROVED,
        comment=text,
        now=now,
    )
    submitter = await find_submitter(workspace_id=workspace_id, post=post, services=services)
    is_someone_else = submitter is not None and submitter.user_id != reviewer.user_id
    if submitter is not None and is_someone_else:
        await services.jobs.enqueue(
            kind=SEND_EMAIL_JOB,
            payload=post_approved_payload(
                to=submitter.email,
                recipient_id=submitter.user_id,
                name=submitter.name,
                reviewer=reviewer.name,
                reviewer_id=reviewer.user_id,
                workspace=reviewer.workspace_name,
                post_id=post_id,
                post_name=name_post(title=post.title, body=post.body),
                comment=text,
            ),
            run_at=now,
            workspace_id=workspace_id,
        )
    return await save_schedule(
        workspace_id=workspace_id,
        post=post,
        scheduled_at=scheduled_at,
        services=services,
        now=now,
    )
