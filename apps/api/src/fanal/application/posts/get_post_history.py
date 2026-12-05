"""Reading what happened to a post: its draft, its submissions and the decisions of its
reviews."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.decisions import is_decision_cancellable
from fanal.application.posts.errors import PostNotFoundError
from fanal.application.posts.members import find_member
from fanal.application.posts.ports import PostEvent, PostHistory, PostServices
from fanal.domain.posts import PostEventKind


async def get_post_history(
    *, caller: AccessClaims, post_id: uuid.UUID, services: PostServices
) -> PostHistory:
    """Return the history of a post of the workspace of the caller, the latest event first: the
    decisions of its reviews and its submissions, then the writing of its draft; and whether the
    caller may still cancel its last decision, so that the Review screen offers it.

    Every member reads it, viewers included.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        PostNotFoundError: When the workspace has no post of this id.
    """
    member = await find_member(caller=caller, services=services)
    workspace_id = member.workspace_id
    post = await services.posts.find(workspace_id=workspace_id, post_id=post_id)
    if post is None:
        raise PostNotFoundError
    events = await services.posts.list_review_events(workspace_id=workspace_id, post_id=post_id)
    created = PostEvent(kind=PostEventKind.CREATED, member=post.author, at=post.created_at)
    review = await services.posts.find_last_review(workspace_id=workspace_id, post_id=post_id)
    can_cancel = is_decision_cancellable(
        member=member, review=review, post=post, now=services.clock.now()
    )
    return PostHistory(events=[*reversed(events), created], can_cancel_decision=can_cancel)
