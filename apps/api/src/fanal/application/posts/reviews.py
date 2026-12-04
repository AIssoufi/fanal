"""What the use cases of the reviews share: the post that waits for a review, and the member to
tell of a decision."""

import uuid

from fanal.application.auth.ports import SessionIdentity
from fanal.application.posts.errors import PostNotFoundError, PostNotPendingReviewError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.domain.posts import PostAction, PostEventKind, allowed_actions


async def find_pending_post(
    *, workspace_id: uuid.UUID, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Return a post of the workspace that waits for a review, its status locked until the end
    of the transaction.

    Raises:
        PostNotFoundError: When the workspace has no post of this id.
        PostNotPendingReviewError: When the post waits for no review.
    """
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    if PostAction.APPROVE not in allowed_actions(status):
        raise PostNotPendingReviewError(status)
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)


async def find_submitter(
    *, workspace_id: uuid.UUID, post: StoredPost, services: PostServices
) -> SessionIdentity | None:
    """Return the member to tell of a decision on a post: the one who submitted it last, or its
    author when no submission was kept, as for the posts of the demo.

    Returns:
        The member, or none once they deleted their account or left the workspace.
    """
    events = await services.posts.list_review_events(workspace_id=workspace_id, post_id=post.id)
    submissions = [event for event in events if event.kind == PostEventKind.SUBMITTED]
    member = submissions[-1].member if submissions else post.author
    if member is None:
        return None
    identity = await services.members.find_identity(member.id)
    if identity is None or identity.workspace_id != workspace_id:
        return None
    return identity
