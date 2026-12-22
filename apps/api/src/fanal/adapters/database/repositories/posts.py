"""Posts of the workspaces, with their threads, their targets and their media, in Postgres."""

import uuid
from collections import defaultdict
from collections.abc import Collection, Sequence
from datetime import datetime

from sqlalchemy import Row, Select, delete, exists, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import ColumnElement

from fanal.adapters.database.models import (
    Media,
    Post,
    PostMedia,
    PostTarget,
    Review,
    SocialAccount,
    Submission,
    ThreadItem,
    User,
)
from fanal.adapters.database.repositories.media import stored_media
from fanal.application.media.ports import StoredMedia
from fanal.application.posts.ports import (
    KEEP,
    NewPost,
    PostAuthor,
    PostChanges,
    PostEvent,
    PostFilters,
    StoredPost,
    StoredReview,
    StoredTarget,
)
from fanal.domain.hashtags import HASHTAG_MARK
from fanal.domain.posts import PostEventKind, PostSort, PostStatus, ReviewDecision, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network, settings_of

REVIEW_EVENT_KINDS = {
    ReviewDecision.APPROVED: PostEventKind.APPROVED,
    ReviewDecision.CHANGES_REQUESTED: PostEventKind.CHANGES_REQUESTED,
}
"""Event of the history that each decision of a review tells."""


def event_member(*, member_id: uuid.UUID | None, name: str | None) -> PostAuthor | None:
    """Return the member of an event of a history, or none once they deleted their account."""
    if member_id is None or name is None:
        return None
    return PostAuthor(id=member_id, name=name)


LIKE_ESCAPE = "\\"
"""Character that makes a wildcard of a LIKE pattern match itself."""

LIKE_WILDCARDS = ("%", "_")
"""Characters that LIKE reads as wildcards."""

NETWORK_ORDER = {network: index for index, network in enumerate(Network)}
"""Rank of each network in the order of the design system, which the targets follow."""

FIRST_THREAD_POSITION = 1
"""Position of the first next message of a thread: the positions count from 1."""

FIRST_MEDIA_POSITION = 1
"""Position of the first media of a post: the positions count from 1."""


def contains_pattern(text: str) -> str:
    """Return the LIKE pattern of the values that hold `text`, its wildcards matching themselves.

    Example:
        `contains_pattern("100 %")` gives `"%100 \\%%"`.
    """
    escaped = text.replace(LIKE_ESCAPE, LIKE_ESCAPE * 2)
    for wildcard in LIKE_WILDCARDS:
        escaped = escaped.replace(wildcard, LIKE_ESCAPE + wildcard)
    return f"%{escaped}%"


def target_order(target: StoredTarget) -> tuple[int, str]:
    """Return the sort key of a target: its network, then the name of its account."""
    return (NETWORK_ORDER[target.network], target.display_name)


class SqlPostRepository:
    """Posts, threads and targets, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def search(self, *, workspace_id: uuid.UUID, filters: PostFilters) -> list[StoredPost]:
        """Return the posts of a workspace that the filters keep, in their order."""
        statement = self._select_posts(workspace_id).where(*self._conditions(filters))
        if filters.sort is PostSort.SCHEDULED:
            statement = statement.order_by(Post.scheduled_at.asc().nulls_last())
        statement = statement.order_by(Post.updated_at.desc(), Post.id)
        rows = (await self._session.execute(statement)).all()
        return await self._complete(rows)

    async def find(self, *, workspace_id: uuid.UUID, post_id: uuid.UUID) -> StoredPost | None:
        """Return a post of a workspace, or none when the workspace has no post of this id."""
        statement = self._select_posts(workspace_id).where(Post.id == post_id)
        rows = (await self._session.execute(statement)).all()
        posts = await self._complete(rows)
        return posts[0] if posts else None

    async def find_status_for_update(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> PostStatus | None:
        """Return the status of a post of a workspace, its row locked until the end of the
        transaction; none when the workspace has no such post."""
        statement = (
            select(Post.status)
            .where(Post.id == post_id, Post.workspace_id == workspace_id)
            .with_for_update()
        )
        status: PostStatus | None = await self._session.scalar(statement)
        return status

    async def find_account_ids(
        self, *, workspace_id: uuid.UUID, account_ids: Collection[uuid.UUID]
    ) -> frozenset[uuid.UUID]:
        """Return the ids among `account_ids` of the social accounts of the workspace, but the
        disconnected ones, which no post goes out on."""
        statement = select(SocialAccount.id).where(
            SocialAccount.workspace_id == workspace_id,
            SocialAccount.id.in_(account_ids),
            SocialAccount.status != AccountStatus.DISCONNECTED,
        )
        return frozenset(await self._session.scalars(statement))

    async def find_posts_on_account_for_update(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> list[tuple[uuid.UUID, PostStatus]]:
        """Return the posts of a workspace that have a target on the account not yet published,
        with their status, their rows locked in the order of their ids until the end of the
        transaction."""
        statement = (
            select(Post.id, Post.status)
            .join(PostTarget, PostTarget.post_id == Post.id)
            .where(
                Post.workspace_id == workspace_id,
                PostTarget.social_account_id == account_id,
                PostTarget.status != TargetStatus.PUBLISHED,
            )
            .order_by(Post.id)
            .with_for_update(of=Post)
        )
        rows = await self._session.execute(statement)
        return [(post_id, status) for post_id, status in rows.all()]

    async def remove_account_targets(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> None:
        """Remove the targets on an account that are not published: those published stay, with
        their statistics."""
        await self._session.execute(
            delete(PostTarget).where(
                PostTarget.workspace_id == workspace_id,
                PostTarget.social_account_id == account_id,
                PostTarget.status != TargetStatus.PUBLISHED,
            )
        )

    async def find_media_ids(
        self, *, workspace_id: uuid.UUID, media_ids: Collection[uuid.UUID]
    ) -> frozenset[uuid.UUID]:
        """Return the ids among `media_ids` of the media of the library of the workspace."""
        statement = select(Media.id).where(
            Media.workspace_id == workspace_id, Media.id.in_(media_ids)
        )
        return frozenset(await self._session.scalars(statement))

    async def create(
        self, *, workspace_id: uuid.UUID, author_id: uuid.UUID, post: NewPost, now: datetime
    ) -> uuid.UUID:
        """Save a new draft written at `now`, with its thread and one target per account, and
        return its id."""
        saved = Post(
            workspace_id=workspace_id,
            author_id=author_id,
            title=post.title,
            body=post.body,
            status=PostStatus.DRAFT,
            scheduled_at=post.scheduled_at,
            repeat_rule=post.repeat_rule,
            created_at=now,
            updated_at=now,
        )
        self._session.add(saved)
        await self._session.flush()
        self._add_targets(
            workspace_id=workspace_id, post_id=saved.id, account_ids=post.account_ids, now=now
        )
        self._add_thread(workspace_id=workspace_id, post_id=saved.id, thread=post.thread)
        self._add_media(workspace_id=workspace_id, post_id=saved.id, media_ids=post.media_ids)
        await self._session.flush()
        return saved.id

    async def update(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, changes: PostChanges, now: datetime
    ) -> None:
        """Apply the changes to a post of a workspace, changed at `now`.

        New accounts replace the targets: the targets of the accounts kept stay as they are. A
        new thread replaces every old message.
        """
        post = await self._session.scalar(
            select(Post).where(Post.id == post_id, Post.workspace_id == workspace_id)
        )
        if post is None:
            return
        if changes.title is not KEEP:
            post.title = changes.title
        if changes.body is not KEEP:
            post.body = changes.body
        if changes.scheduled_at is not KEEP:
            post.scheduled_at = changes.scheduled_at
        if changes.repeat_rule is not KEEP:
            post.repeat_rule = changes.repeat_rule
        if changes.account_ids is not KEEP:
            await self._replace_targets(
                workspace_id=workspace_id,
                post_id=post_id,
                account_ids=changes.account_ids,
                now=now,
            )
        if changes.thread is not KEEP:
            await self._replace_thread(
                workspace_id=workspace_id, post_id=post_id, thread=changes.thread
            )
        if changes.media_ids is not KEEP:
            await self._replace_media(
                workspace_id=workspace_id, post_id=post_id, media_ids=changes.media_ids
            )
        post.updated_at = now
        await self._session.flush()

    async def schedule(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        scheduled_at: datetime,
        now: datetime,
    ) -> None:
        """Make a post of a workspace scheduled for `scheduled_at`, changed at `now`. Its
        targets stay pending until the queue sends them (T13)."""
        await self._session.execute(
            update(Post)
            .where(Post.id == post_id, Post.workspace_id == workspace_id)
            .values(status=PostStatus.SCHEDULED, scheduled_at=scheduled_at, updated_at=now)
        )

    async def list_texts_with_hashtags(self, workspace_id: uuid.UUID) -> list[tuple[str, ...]]:
        """Return the texts of each post of a workspace, whatever its status, that may hold a
        hashtag: its body and the messages of its thread that hold a `#`."""
        bodies = await self._session.execute(
            select(Post.id, Post.body).where(
                Post.workspace_id == workspace_id, Post.body.contains(HASHTAG_MARK)
            )
        )
        messages = await self._session.execute(
            select(ThreadItem.post_id, ThreadItem.body)
            .where(ThreadItem.workspace_id == workspace_id, ThreadItem.body.contains(HASHTAG_MARK))
            .order_by(ThreadItem.post_id, ThreadItem.position)
        )
        texts: defaultdict[uuid.UUID, list[str]] = defaultdict(list)
        for post_id, text in [*bodies, *messages]:
            texts[post_id].append(text)
        return [tuple(post_texts) for post_texts in texts.values()]

    async def save_date(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        scheduled_at: datetime,
        now: datetime,
    ) -> None:
        """Change the planned date of a post of a workspace, changed at `now`."""
        await self._session.execute(
            update(Post)
            .where(Post.id == post_id, Post.workspace_id == workspace_id)
            .values(scheduled_at=scheduled_at, updated_at=now)
        )

    async def save_status(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, status: PostStatus, now: datetime
    ) -> None:
        """Change the status of a post of a workspace, changed at `now`."""
        await self._session.execute(
            update(Post)
            .where(Post.id == post_id, Post.workspace_id == workspace_id)
            .values(status=status, updated_at=now)
        )

    async def reset_failed_targets(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, now: datetime
    ) -> list[uuid.UUID]:
        """Make the failed targets of a post pending again and return their accounts, and start
        the tries of every target not yet published over. Each keeps the last answer of its
        network until it is published; the published targets stay as they are."""
        of_the_post = (PostTarget.post_id == post_id, PostTarget.workspace_id == workspace_id)
        no_tries = {"attempts": 0, "first_attempt_at": None, "last_attempt_at": None}
        await self._session.execute(
            update(PostTarget)
            .where(*of_the_post, PostTarget.status == TargetStatus.PENDING)
            .values(**no_tries)
        )
        rows = await self._session.scalars(
            update(PostTarget)
            .where(*of_the_post, PostTarget.status == TargetStatus.FAILED)
            .values(status=TargetStatus.PENDING, updated_at=now, **no_tries)
            .returning(PostTarget.social_account_id)
        )
        return list(rows)

    async def save_submission(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, submitter_id: uuid.UUID, now: datetime
    ) -> None:
        """Keep that a member submitted a post of a workspace at `now`; its status changes apart."""
        self._session.add(
            Submission(
                workspace_id=workspace_id,
                post_id=post_id,
                submitter_id=submitter_id,
                created_at=now,
            )
        )
        await self._session.flush()

    async def save_review(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        reviewer_id: uuid.UUID,
        decision: ReviewDecision,
        comment: str | None,
        now: datetime,
    ) -> None:
        """Keep the decision of an admin on a post of a workspace, taken at `now`; its status
        changes apart."""
        self._session.add(
            Review(
                workspace_id=workspace_id,
                post_id=post_id,
                reviewer_id=reviewer_id,
                decision=decision,
                comment=comment,
                created_at=now,
            )
        )
        await self._session.flush()

    async def list_review_events(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> list[PostEvent]:
        """Return the submissions of a post of a workspace and the decisions of its reviews,
        oldest first, each with the name of its member, none for a member who left."""
        submissions = await self._session.execute(
            select(Submission.submitter_id, User.name, Submission.created_at)
            .outerjoin(User, User.id == Submission.submitter_id)
            .where(Submission.post_id == post_id, Submission.workspace_id == workspace_id)
        )
        reviews = await self._session.execute(
            select(
                Review.reviewer_id, User.name, Review.created_at, Review.decision, Review.comment
            )
            .outerjoin(User, User.id == Review.reviewer_id)
            .where(Review.post_id == post_id, Review.workspace_id == workspace_id)
        )
        events = [
            PostEvent(
                kind=PostEventKind.SUBMITTED,
                member=event_member(member_id=row.submitter_id, name=row.name),
                at=row.created_at,
            )
            for row in submissions
        ]
        events.extend(
            PostEvent(
                kind=REVIEW_EVENT_KINDS[row.decision],
                member=event_member(member_id=row.reviewer_id, name=row.name),
                at=row.created_at,
                comment=row.comment,
            )
            for row in reviews
        )
        return sorted(events, key=lambda event: event.at)

    async def find_last_review(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> StoredReview | None:
        """Return the latest decision on a post of a workspace; none when no admin decided."""
        row = (
            await self._session.execute(
                select(Review.id, Review.reviewer_id, Review.decision, Review.created_at)
                .where(Review.post_id == post_id, Review.workspace_id == workspace_id)
                .order_by(Review.created_at.desc(), Review.id.desc())
                .limit(1)
            )
        ).one_or_none()
        if row is None:
            return None
        return StoredReview(
            id=row.id, reviewer_id=row.reviewer_id, decision=row.decision, decided_at=row.created_at
        )

    async def delete_review(self, *, workspace_id: uuid.UUID, review_id: uuid.UUID) -> None:
        """Forget a decision of a workspace, which leaves the history of its post."""
        await self._session.execute(
            delete(Review).where(Review.id == review_id, Review.workspace_id == workspace_id)
        )

    async def delete(self, *, workspace_id: uuid.UUID, post_id: uuid.UUID) -> None:
        """Delete a post of a workspace; the database deletes its thread, its targets, its media
        links and its reviews with it."""
        await self._session.execute(
            delete(Post).where(Post.id == post_id, Post.workspace_id == workspace_id)
        )

    @staticmethod
    def _select_posts(workspace_id: uuid.UUID) -> Select[Post, str]:
        """Return the query of the posts of a workspace with the name of their author, none for
        a post whose author left."""
        return (
            select(Post, User.name)
            .outerjoin(User, User.id == Post.author_id)
            .where(Post.workspace_id == workspace_id)
        )

    @staticmethod
    def _conditions(filters: PostFilters) -> list[ColumnElement[bool]]:
        """Return the conditions that a post must meet to be kept by the filters."""
        conditions: list[ColumnElement[bool]] = []
        if filters.statuses:
            conditions.append(Post.status.in_(filters.statuses))
        if filters.networks:
            on_network = (
                select(PostTarget.id)
                .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
                .where(PostTarget.post_id == Post.id, SocialAccount.network.in_(filters.networks))
            )
            conditions.append(exists(on_network))
        if filters.scheduled_within is not None:
            period = filters.scheduled_within
            conditions.append(Post.scheduled_at >= period.start)
            conditions.append(Post.scheduled_at < period.end)
        if filters.query is not None:
            pattern = contains_pattern(filters.query)
            in_thread = select(ThreadItem.id).where(
                ThreadItem.post_id == Post.id,
                ThreadItem.body.ilike(pattern, escape=LIKE_ESCAPE),
            )
            conditions.append(
                or_(
                    Post.title.ilike(pattern, escape=LIKE_ESCAPE),
                    Post.body.ilike(pattern, escape=LIKE_ESCAPE),
                    exists(in_thread),
                )
            )
        return conditions

    async def _complete(self, rows: Sequence[Row[Post, str]]) -> list[StoredPost]:
        """Return the posts of the rows, with their threads, their targets and their media, in
        their order."""
        post_ids = [post.id for post, _ in rows]
        if not post_ids:
            return []
        threads = await self._read_threads(post_ids)
        targets = await self._read_targets(post_ids)
        media = await self._read_media(post_ids)
        return [
            StoredPost(
                id=post.id,
                title=post.title,
                body=post.body,
                status=post.status,
                scheduled_at=post.scheduled_at,
                repeat_rule=post.repeat_rule,
                author=(
                    None
                    if post.author_id is None
                    else PostAuthor(id=post.author_id, name=author_name)
                ),
                thread=tuple(threads[post.id]),
                targets=tuple(sorted(targets[post.id], key=target_order)),
                created_at=post.created_at,
                updated_at=post.updated_at,
                media=tuple(media[post.id]),
            )
            for post, author_name in rows
        ]

    async def _read_threads(self, post_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[str]]:
        """Return the next messages of the threads of the posts, in their order."""
        statement = (
            select(ThreadItem.post_id, ThreadItem.body)
            .where(ThreadItem.post_id.in_(post_ids))
            .order_by(ThreadItem.post_id, ThreadItem.position)
        )
        threads: dict[uuid.UUID, list[str]] = defaultdict(list)
        for post_id, body in await self._session.execute(statement):
            threads[post_id].append(body)
        return threads

    async def _read_media(self, post_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[StoredMedia]]:
        """Return the media of the posts, in their order."""
        statement = (
            select(PostMedia.post_id, Media)
            .join(Media, Media.id == PostMedia.media_id)
            .where(PostMedia.post_id.in_(post_ids))
            .order_by(PostMedia.post_id, PostMedia.position)
        )
        media: dict[uuid.UUID, list[StoredMedia]] = defaultdict(list)
        for post_id, row in await self._session.execute(statement):
            media[post_id].append(stored_media(row))
        return media

    async def _read_targets(self, post_ids: list[uuid.UUID]) -> dict[uuid.UUID, list[StoredTarget]]:
        """Return the targets of the posts, with the name of their accounts, their tries,
        whether the accounts ask a review and their signatures."""
        statement = (
            select(
                PostTarget,
                SocialAccount.network,
                SocialAccount.display_name,
                SocialAccount.handle,
                SocialAccount.settings,
            )
            .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
            .where(PostTarget.post_id.in_(post_ids))
        )
        targets: dict[uuid.UUID, list[StoredTarget]] = defaultdict(list)
        rows = await self._session.execute(statement)
        for target, network, display_name, handle, settings in rows:
            targets[target.post_id].append(
                StoredTarget(
                    account_id=target.social_account_id,
                    network=network,
                    display_name=display_name,
                    handle=handle,
                    status=target.status,
                    published_at=target.published_at,
                    network_answer=target.last_error,
                    attempts=target.attempts,
                    first_attempt_at=target.first_attempt_at,
                    last_attempt_at=target.last_attempt_at,
                    requires_review=settings_of(settings).requires_review,
                    signature=settings_of(settings).signature,
                )
            )
        return targets

    def _add_targets(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        account_ids: Collection[uuid.UUID],
        now: datetime,
    ) -> None:
        """Add a pending target of the post on each account."""
        self._session.add_all(
            PostTarget(
                workspace_id=workspace_id,
                post_id=post_id,
                social_account_id=account_id,
                created_at=now,
                updated_at=now,
            )
            for account_id in account_ids
        )

    async def _replace_targets(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        account_ids: tuple[uuid.UUID, ...],
        now: datetime,
    ) -> None:
        """Make the accounts the targets of the post: drop the others, add the missing ones."""
        await self._session.execute(
            delete(PostTarget).where(
                PostTarget.post_id == post_id,
                PostTarget.workspace_id == workspace_id,
                PostTarget.social_account_id.not_in(account_ids),
            )
        )
        kept = set(
            await self._session.scalars(
                select(PostTarget.social_account_id).where(PostTarget.post_id == post_id)
            )
        )
        missing = [account_id for account_id in account_ids if account_id not in kept]
        self._add_targets(workspace_id=workspace_id, post_id=post_id, account_ids=missing, now=now)

    def _add_thread(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, thread: tuple[str, ...]
    ) -> None:
        """Add the next messages of the thread of a post, in their order."""
        self._session.add_all(
            ThreadItem(workspace_id=workspace_id, post_id=post_id, position=position, body=body)
            for position, body in enumerate(thread, start=FIRST_THREAD_POSITION)
        )

    async def _replace_thread(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, thread: tuple[str, ...]
    ) -> None:
        """Make the messages the thread of the post, in place of its old ones."""
        await self._session.execute(
            delete(ThreadItem).where(
                ThreadItem.post_id == post_id, ThreadItem.workspace_id == workspace_id
            )
        )
        self._add_thread(workspace_id=workspace_id, post_id=post_id, thread=thread)

    def _add_media(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, media_ids: tuple[uuid.UUID, ...]
    ) -> None:
        """Add the media of a post, in their order."""
        self._session.add_all(
            PostMedia(
                workspace_id=workspace_id, post_id=post_id, media_id=media_id, position=position
            )
            for position, media_id in enumerate(media_ids, start=FIRST_MEDIA_POSITION)
        )

    async def _replace_media(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, media_ids: tuple[uuid.UUID, ...]
    ) -> None:
        """Make the media those of the post, in place of its old ones."""
        await self._session.execute(
            delete(PostMedia).where(
                PostMedia.post_id == post_id, PostMedia.workspace_id == workspace_id
            )
        )
        self._add_media(workspace_id=workspace_id, post_id=post_id, media_ids=media_ids)
