"""What scheduling a post and publishing it at once share: the post locked in a status that
allows it, and the checks of what it needs to go out."""

import uuid
from datetime import datetime

from fanal.application.posts.errors import PostNotFoundError, PostNotSchedulableError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.domain.posts import PostAction, allowed_actions
from fanal.domain.publishing import PublishingIssue, alt_text_issues, content_issues


async def find_schedulable_post(
    *, workspace_id: uuid.UUID, post_id: uuid.UUID, services: PostServices
) -> StoredPost:
    """Return a post of the workspace whose status lets it be scheduled, its status locked
    until the end of the transaction.

    Raises:
        PostNotFoundError: When the workspace has no post of this id.
        PostNotSchedulableError: When the post is not a draft.
    """
    status = await services.posts.find_status_for_update(workspace_id=workspace_id, post_id=post_id)
    if status is None:
        raise PostNotFoundError
    if PostAction.SCHEDULE not in allowed_actions(status):
        raise PostNotSchedulableError(status)
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)


def post_content_issues(post: StoredPost) -> list[PublishingIssue]:
    """Return what the text, the thread, the accounts and the images of a post lack before it
    goes out."""
    issues = content_issues(
        messages=[post.body, *post.thread],
        networks=[target.network for target in post.targets],
    )
    return [*issues, *alt_text_issues(post.media)]


async def save_schedule(
    *,
    workspace_id: uuid.UUID,
    post_id: uuid.UUID,
    scheduled_at: datetime,
    services: PostServices,
) -> StoredPost:
    """Schedule a checked post for `scheduled_at`, commit, and return it.

    Raises:
        PostNotFoundError: When the post is gone once scheduled, deleted meanwhile.
    """
    await services.posts.schedule(
        workspace_id=workspace_id,
        post_id=post_id,
        scheduled_at=scheduled_at,
        now=services.clock.now(),
    )
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post_id, services=services)
