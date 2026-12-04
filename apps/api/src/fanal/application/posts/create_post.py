"""Writing a new post, saved as a draft."""

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.list_posts import read_saved_post
from fanal.application.posts.members import find_writer
from fanal.application.posts.ports import NewPost, PostServices, StoredPost
from fanal.application.posts.targets import check_accounts, check_media, unique_ids
from fanal.domain.posts import normalize_thread, normalize_title


async def create_post(*, caller: AccessClaims, post: NewPost, services: PostServices) -> StoredPost:
    """Save a new draft of the caller in their workspace, and return it.

    The title loses its surrounding blanks, the thread its blank messages, and each account
    and each media counts once. The draft keeps its planned date and its repetition, if any,
    without being scheduled.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        RoleNotAllowedError: When the caller is a viewer.
        UnknownAccountsError: When an account is not a social account of the workspace.
        UnknownMediaError: When a media is not a media of the library of the workspace.
    """
    member = await find_writer(caller=caller, services=services)
    account_ids = unique_ids(post.account_ids)
    await check_accounts(
        workspace_id=member.workspace_id, account_ids=account_ids, services=services
    )
    media_ids = unique_ids(post.media_ids)
    await check_media(workspace_id=member.workspace_id, media_ids=media_ids, services=services)
    draft = NewPost(
        title=normalize_title(post.title),
        body=post.body,
        scheduled_at=post.scheduled_at,
        account_ids=account_ids,
        repeat_rule=post.repeat_rule,
        thread=normalize_thread(post.thread),
        media_ids=media_ids,
    )
    post_id = await services.posts.create(
        workspace_id=member.workspace_id,
        author_id=member.user_id,
        post=draft,
        now=services.clock.now(),
    )
    await services.unit_of_work.commit()
    return await read_saved_post(
        workspace_id=member.workspace_id, post_id=post_id, services=services
    )
