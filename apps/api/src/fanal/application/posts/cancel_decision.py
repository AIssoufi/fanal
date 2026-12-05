"""Cancelling the last decision on a post, which puts it back among the posts to review."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.emails.messages import SEND_EMAIL_JOB, decision_email_matching
from fanal.application.posts.errors import DecisionNotCancellableError, PostNotFoundError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_reviewer
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, post_jobs_matching
from fanal.domain.posts import PostStatus, ReviewDecision, can_cancel_decision


async def cancel_decision(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Cancel the last decision of the caller on a post of their workspace, which waits for a
    review again, and return it.

    Only the admin who took the last decision cancels it, while the post stays as the decision
    left it: an approved post before its date, a post sent back before its author changes or
    submits it. The decision leaves the history of the post. An approved post leaves the queue
    of the publications; the e-mail of the decision does too, unless it was sent already.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is not an admin.
        PostNotFoundError: When the workspace has no post of this id.
        DecisionNotCancellableError: When the post has no decision of the caller to cancel, or
            changed since.
    """
    reviewer = await find_reviewer(caller=caller, services=services)
    workspace_id = reviewer.workspace_id
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    review = await services.posts.find_last_review(workspace_id=workspace_id, post_id=post_id)
    if review is None or review.reviewer_id != reviewer.user_id:
        raise DecisionNotCancellableError
    post = await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
    now = services.clock.now()
    is_cancellable = can_cancel_decision(
        decision=review.decision,
        decided_at=review.decided_at,
        status=post.status,
        changed_at=post.updated_at,
        scheduled_at=post.scheduled_at,
        now=now,
    )
    if not is_cancellable:
        raise DecisionNotCancellableError

    await services.posts.delete_review(workspace_id=workspace_id, review_id=review.id)
    await services.posts.save_status(
        workspace_id=workspace_id, post_id=post_id, status=PostStatus.PENDING_REVIEW, now=now
    )
    if review.decision is ReviewDecision.APPROVED:
        await services.jobs.cancel_queued(
            kind=PUBLISH_TARGET_JOB, workspace_id=workspace_id, matching=post_jobs_matching(post_id)
        )
    await services.jobs.cancel_queued(
        kind=SEND_EMAIL_JOB,
        workspace_id=workspace_id,
        matching=decision_email_matching(decision=review.decision, post_id=post_id),
    )
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
