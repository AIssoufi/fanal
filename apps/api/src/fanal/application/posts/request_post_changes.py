"""Sending a submitted post back to its author, with what to change."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.emails.messages import (
    SEND_EMAIL_JOB,
    changes_requested_payload,
    name_post,
)
from fanal.application.posts.errors import BlankReviewCommentError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_reviewer
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.posts.reviews import find_pending_post, find_submitter
from fanal.domain.posts import PostAction, ReviewDecision, next_status, normalize_review_comment


async def request_post_changes(
    *, caller: AccessClaims, post_id: uuid.UUID, comment: str, services: PostServices
) -> StoredPost:
    """Send a post of the workspace of the caller that waits for a review back to its author,
    with a comment, and return it.

    The post comes back to the drafts of its team as a post whose changes were asked: it is
    changed, then submitted again. The decision and its comment are kept for the history of the
    post, and the member who submitted it receives the comment by e-mail, unless they are the
    admin who asks.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is not an admin.
        BlankReviewCommentError: When the comment is blank.
        PostNotFoundError: When the workspace has no post of this id.
        PostNotPendingReviewError: When the post waits for no review.
    """
    reviewer = await find_reviewer(caller=caller, services=services)
    text = normalize_review_comment(comment)
    if text is None:
        raise BlankReviewCommentError
    workspace_id = reviewer.workspace_id
    post = await find_pending_post(workspace_id=workspace_id, post_id=post_id, services=services)
    now = services.clock.now()

    await services.posts.save_status(
        workspace_id=workspace_id,
        post_id=post_id,
        status=next_status(post.status, PostAction.REQUEST_CHANGES),
        now=now,
    )
    await services.posts.save_review(
        workspace_id=workspace_id,
        post_id=post_id,
        reviewer_id=reviewer.user_id,
        decision=ReviewDecision.CHANGES_REQUESTED,
        comment=text,
        now=now,
    )
    submitter = await find_submitter(workspace_id=workspace_id, post=post, services=services)
    is_someone_else = submitter is not None and submitter.user_id != reviewer.user_id
    if submitter is not None and is_someone_else:
        await services.jobs.enqueue(
            kind=SEND_EMAIL_JOB,
            payload=changes_requested_payload(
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
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
