"""What scheduling a post and publishing it at once share: the post locked in a status that
allows it, and the checks of what it needs to go out."""

import uuid
from datetime import datetime

from fanal.application.posts.errors import PostNotFoundError, PostNotSchedulableError
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.ports import PostServices, StoredPost
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.posts import PostAction, allowed_actions
from fanal.domain.publishing import PublishingIssue, alt_text_issues, content_issues
from fanal.domain.social_accounts import Network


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
    goes out: its text counts with the signature of each account."""
    signatures: dict[Network, list[str]] = {}
    for target in post.targets:
        signatures.setdefault(target.network, []).append(target.signature)
    issues = content_issues(
        messages=[post.body, *post.thread],
        networks=[target.network for target in post.targets],
        signatures=signatures,
    )
    return [*issues, *alt_text_issues(post.media)]


async def save_schedule(
    *,
    workspace_id: uuid.UUID,
    post: StoredPost,
    scheduled_at: datetime,
    services: PostServices,
    now: datetime | None = None,
) -> StoredPost:
    """Schedule a checked post for `scheduled_at`, queue one `publish_target` job per target,
    due at that time, commit, and return the post.

    The post is changed at `now`, the time of the clock by default: an approval gives the time
    of its decision, so that the decision may be cancelled while the post stays as it left it.

    Raises:
        PostNotFoundError: When the post is gone once scheduled, deleted meanwhile.
    """
    await services.posts.schedule(
        workspace_id=workspace_id,
        post_id=post.id,
        scheduled_at=scheduled_at,
        now=now or services.clock.now(),
    )
    for target in post.targets:
        await services.jobs.enqueue(
            kind=PUBLISH_TARGET_JOB,
            payload=publish_target_payload(post_id=post.id, account_id=target.account_id),
            run_at=scheduled_at,
            workspace_id=workspace_id,
        )
    await services.unit_of_work.commit()
    return await read_saved_post(workspace_id=workspace_id, post_id=post.id, services=services)
