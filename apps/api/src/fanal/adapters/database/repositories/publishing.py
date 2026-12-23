"""Targets and posts in Postgres, as the dispatcher reads and settles them, and repeats the
daily posts."""

import uuid
from datetime import datetime

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import (
    Media,
    Post,
    PostMedia,
    PostTarget,
    SocialAccount,
    ThreadItem,
    User,
    Workspace,
)
from fanal.application.publishing.ports import (
    FailureNotice,
    PublishMedia,
    RepeatedPost,
    Repetition,
    TargetKey,
    TargetToPublish,
)
from fanal.domain.posts import PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import Network, settings_of


def _count_try(tried_at: datetime) -> dict[str, object]:
    """Return the values that count one more try of a target, started at `tried_at`: the first
    try of a round keeps its time."""
    return {
        "attempts": PostTarget.attempts + 1,
        "first_attempt_at": func.coalesce(PostTarget.first_attempt_at, tried_at),
        "last_attempt_at": tried_at,
    }


class SqlPublishing:
    """Targets read and settled in a database session, inside the transaction of one job."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def find_target_for_update(self, key: TargetKey) -> TargetToPublish | None:
        """Return a target with its post and its account, the post and the target locked until
        the end of the transaction, or none when the post or the account is gone.

        The post is locked first, as each job of its targets does, so that they wait for one
        another instead of locking in two orders.
        """
        post = (
            await self._session.execute(
                select(Post.id, Post.status, Post.body)
                .where(Post.id == key.post_id, Post.workspace_id == key.workspace_id)
                .with_for_update()
            )
        ).one_or_none()
        if post is None:
            return None
        target = (
            await self._session.execute(
                select(
                    PostTarget.id,
                    PostTarget.status,
                    SocialAccount.network,
                    SocialAccount.handle,
                    SocialAccount.status.label("account_status"),
                    SocialAccount.expires_at,
                    SocialAccount.settings,
                )
                .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
                .where(
                    PostTarget.post_id == key.post_id,
                    PostTarget.social_account_id == key.account_id,
                    PostTarget.workspace_id == key.workspace_id,
                )
                .with_for_update(of=PostTarget)
            )
        ).one_or_none()
        if target is None:
            return None
        return TargetToPublish(
            id=target.id,
            post_id=post.id,
            post_status=post.status,
            status=target.status,
            network=target.network,
            handle=target.handle,
            body=post.body,
            thread=await self._read_thread(post.id),
            media=await self._read_media(post.id),
            account_status=target.account_status,
            account_expires_at=target.expires_at,
            signature=settings_of(target.settings).signature,
        )

    async def save_published(
        self,
        *,
        target_id: uuid.UUID,
        external_id: str,
        published_at: datetime,
        tried_at: datetime,
    ) -> None:
        """Record that a target is published, with its id on the network, and count the try
        that started at `tried_at`."""
        await self._session.execute(
            update(PostTarget)
            .where(PostTarget.id == target_id)
            .values(
                status=TargetStatus.PUBLISHED,
                external_id=external_id,
                published_at=published_at,
                last_error=None,
                updated_at=published_at,
                **_count_try(tried_at),
            )
        )

    async def save_failure(
        self, *, target_id: uuid.UUID, answer: str | None, is_final: bool, tried_at: datetime
    ) -> None:
        """Record the answer of the network to a try that failed, and count the try that started
        at `tried_at`; a final failure makes the target failed, otherwise it stays pending for
        its next try."""
        status = TargetStatus.FAILED if is_final else TargetStatus.PENDING
        await self._session.execute(
            update(PostTarget)
            .where(PostTarget.id == target_id)
            .values(status=status, last_error=answer, **_count_try(tried_at))
        )

    async def list_target_statuses(self, post_id: uuid.UUID) -> list[TargetStatus]:
        """Return the status of every target of a post."""
        rows = await self._session.scalars(
            select(PostTarget.status).where(PostTarget.post_id == post_id)
        )
        return list(rows)

    async def save_post_status(
        self, *, post_id: uuid.UUID, status: PostStatus, now: datetime
    ) -> None:
        """Change the status of a post, changed at `now`."""
        await self._session.execute(
            update(Post).where(Post.id == post_id).values(status=status, updated_at=now)
        )

    async def find_failure_notice(self, post_id: uuid.UUID) -> FailureNotice | None:
        """Return what the author of a failed post is told, with the networks of its failed
        targets in their order, or none once the author deleted their account."""
        post = (
            await self._session.execute(
                select(
                    Post.workspace_id,
                    Workspace.name.label("workspace_name"),
                    Post.title,
                    Post.body,
                    User.id.label("author_id"),
                    User.email,
                    User.name,
                )
                .join(User, User.id == Post.author_id)
                .join(Workspace, Workspace.id == Post.workspace_id)
                .where(Post.id == post_id)
            )
        ).one_or_none()
        if post is None:
            return None
        networks = await self._session.scalars(
            select(SocialAccount.network)
            .join(PostTarget, PostTarget.social_account_id == SocialAccount.id)
            .where(PostTarget.post_id == post_id, PostTarget.status == TargetStatus.FAILED)
        )
        return FailureNotice(
            workspace_id=post.workspace_id,
            workspace_name=post.workspace_name,
            author_id=post.author_id,
            email=post.email,
            name=post.name,
            title=post.title,
            body=post.body,
            networks=tuple(sorted(networks, key=list(Network).index)),
        )

    async def find_repetition(self, post_id: uuid.UUID) -> Repetition | None:
        """Return how a daily post repeats, or none for a post that does not repeat or has no
        date. Its time zone is that of its author, or the one that the deletion of their account
        left on the post."""
        row = (
            await self._session.execute(
                select(
                    Post.scheduled_at,
                    func.coalesce(User.timezone, Post.time_zone).label("time_zone"),
                )
                .outerjoin(User, User.id == Post.author_id)
                .where(Post.id == post_id, Post.repeat_rule == RepeatRule.DAILY)
            )
        ).one_or_none()
        if row is None or row.scheduled_at is None:
            return None
        return Repetition(scheduled_at=row.scheduled_at, time_zone=row.time_zone)

    async def save_repetition(
        self, *, post_id: uuid.UUID, scheduled_at: datetime, time_zone: str | None, now: datetime
    ) -> RepeatedPost:
        """Save the next post of a daily post, written at `now`: its title, text, thread, media,
        author and repetition, scheduled for `scheduled_at`, with a pending target per account
        of the post. It keeps `time_zone` for the day when its author has no account left."""
        post = await self._session.get_one(Post, post_id)
        workspace_id = post.workspace_id
        copy = Post(
            workspace_id=workspace_id,
            author_id=post.author_id,
            title=post.title,
            body=post.body,
            status=PostStatus.SCHEDULED,
            scheduled_at=scheduled_at,
            repeat_rule=post.repeat_rule,
            time_zone=time_zone,
            created_at=now,
            updated_at=now,
        )
        self._session.add(copy)
        await self._session.flush()
        thread = await self._session.scalars(
            select(ThreadItem).where(ThreadItem.post_id == post_id).order_by(ThreadItem.position)
        )
        self._session.add_all(
            ThreadItem(
                workspace_id=workspace_id, post_id=copy.id, position=item.position, body=item.body
            )
            for item in thread
        )
        media = await self._session.scalars(
            select(PostMedia).where(PostMedia.post_id == post_id).order_by(PostMedia.position)
        )
        self._session.add_all(
            PostMedia(
                workspace_id=workspace_id,
                post_id=copy.id,
                media_id=item.media_id,
                position=item.position,
            )
            for item in media
        )
        account_ids = tuple(
            await self._session.scalars(
                select(PostTarget.social_account_id)
                .where(PostTarget.post_id == post_id)
                .order_by(PostTarget.created_at, PostTarget.id)
            )
        )
        self._session.add_all(
            PostTarget(
                workspace_id=workspace_id,
                post_id=copy.id,
                social_account_id=account_id,
                created_at=now,
                updated_at=now,
            )
            for account_id in account_ids
        )
        await self._session.flush()
        return RepeatedPost(id=copy.id, workspace_id=workspace_id, account_ids=account_ids)

    async def _read_thread(self, post_id: uuid.UUID) -> tuple[str, ...]:
        """Return the next messages of a post, in their order."""
        rows = await self._session.scalars(
            select(ThreadItem.body)
            .where(ThreadItem.post_id == post_id)
            .order_by(ThreadItem.position)
        )
        return tuple(rows)

    async def _read_media(self, post_id: uuid.UUID) -> tuple[PublishMedia, ...]:
        """Return the media of a post, in their order."""
        rows = await self._session.execute(
            select(Media.r2_key, Media.mime_type, Media.alt_text)
            .join(PostMedia, PostMedia.media_id == Media.id)
            .where(PostMedia.post_id == post_id)
            .order_by(PostMedia.position)
        )
        return tuple(
            PublishMedia(key=row.r2_key, mime_type=row.mime_type, alt_text=row.alt_text)
            for row in rows
        )
