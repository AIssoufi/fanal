"""Targets and posts in Postgres, as the dispatcher reads and settles them."""

import uuid
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import (
    Media,
    Post,
    PostMedia,
    PostTarget,
    SocialAccount,
    ThreadItem,
)
from fanal.application.publishing.ports import PublishMedia, TargetKey, TargetToPublish
from fanal.domain.posts import PostStatus, TargetStatus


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
                    PostTarget.id, PostTarget.status, SocialAccount.network, SocialAccount.handle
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
        )

    async def save_published(
        self, *, target_id: uuid.UUID, external_id: str, published_at: datetime
    ) -> None:
        """Record that a target is published, with its id on the network."""
        await self._session.execute(
            update(PostTarget)
            .where(PostTarget.id == target_id)
            .values(
                status=TargetStatus.PUBLISHED,
                external_id=external_id,
                published_at=published_at,
                last_error=None,
                updated_at=published_at,
            )
        )

    async def save_failure(
        self, *, target_id: uuid.UUID, answer: str | None, is_final: bool
    ) -> None:
        """Record the answer of the network to a try that failed; a final failure makes the
        target failed, otherwise it stays pending for its next try."""
        status = TargetStatus.FAILED if is_final else TargetStatus.PENDING
        await self._session.execute(
            update(PostTarget)
            .where(PostTarget.id == target_id)
            .values(status=status, last_error=answer)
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
