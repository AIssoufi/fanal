"""In-memory doubles of the posts, to test their use cases alone and their routes."""

import uuid
from collections.abc import Collection, Sequence
from dataclasses import dataclass, field
from datetime import datetime

from fanal.application.accounts.ports import (
    AccountActivity,
    AccountServices,
    GrantedAccount,
    StoredSocialAccount,
)
from fanal.application.auth.ports import AccessClaims
from fanal.application.media.ports import StoredMedia
from fanal.application.posts.ports import (
    KEEP,
    NewPost,
    PostAuthor,
    PostChanges,
    PostEvent,
    PostFilters,
    PostServices,
    StoredPost,
    StoredReview,
    StoredTarget,
)
from fanal.domain.posts import (
    PostEventKind,
    PostSort,
    PostStatus,
    RepeatRule,
    ReviewDecision,
    TargetStatus,
)
from fanal.domain.social_accounts import AccountSettings, AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeServices, FakeUser, InMemoryAccounts

NETWORK_ORDER = list(Network)
"""Order of the networks of the design system, which the targets follow."""


@dataclass
class FakeSocialAccount:
    """Social account of `InMemoryPosts`."""

    id: uuid.UUID
    workspace_id: uuid.UUID
    network: Network
    display_name: str
    handle: str
    status: AccountStatus = AccountStatus.CONNECTED
    token_encrypted: bytes | None = None
    expires_at: datetime | None = None
    settings: AccountSettings = field(default_factory=AccountSettings)
    updated_at: datetime | None = None

    def stored(self) -> StoredSocialAccount:
        """Return the account as the repository finds it, without its token."""
        return StoredSocialAccount(
            id=self.id,
            network=self.network,
            display_name=self.display_name,
            handle=self.handle,
            status=self.status,
            expires_at=self.expires_at,
            settings=self.settings,
        )

    @property
    def is_listed(self) -> bool:
        """Whether the workspace still has it: a disconnected account is no longer listed."""
        return self.status is not AccountStatus.DISCONNECTED


@dataclass
class FakePost:
    """Post of `InMemoryPosts`."""

    id: uuid.UUID
    workspace_id: uuid.UUID
    author: PostAuthor | None
    title: str | None
    body: str
    status: PostStatus
    scheduled_at: datetime | None
    account_ids: list[uuid.UUID]
    created_at: datetime
    updated_at: datetime
    thread: list[str] = field(default_factory=list)
    repeat_rule: RepeatRule | None = None
    media_ids: list[uuid.UUID] = field(default_factory=list)
    target_statuses: dict[uuid.UUID, TargetStatus] = field(default_factory=dict)
    """Status of the target of each account, pending when missing."""
    published_at: dict[uuid.UUID, datetime] = field(default_factory=dict)
    """Time of the publishing of each target published."""
    attempts: dict[uuid.UUID, int] = field(default_factory=dict)
    """Tries of the target of each account, 0 when missing."""
    events: list[PostEvent] = field(default_factory=list)
    """Submissions and decisions of the reviews, in the order they were saved."""
    reviews: list[StoredReview] = field(default_factory=list)
    """Decisions of the reviews, in the order they were saved, each with an event."""


def holds(text: str | None, query: str) -> bool:
    """Return whether a text holds the query, whatever the case."""
    return text is not None and query.casefold() in text.casefold()


@dataclass
class InMemoryPosts:
    """Posts and social accounts in lists, which record the locks taken. It stands for both
    repositories: the posts and the social accounts."""

    members: InMemoryAccounts = field(default_factory=InMemoryAccounts)
    """Users of the workspaces, who write the posts."""
    posts: list[FakePost] = field(default_factory=list)
    accounts: list[FakeSocialAccount] = field(default_factory=list)
    media: list[tuple[uuid.UUID, StoredMedia]] = field(default_factory=list)
    """Media of the libraries, each with the id of its workspace."""
    locked: list[uuid.UUID] = field(default_factory=list)
    """Posts whose status a use case locked, in order."""

    def add_media(
        self,
        *,
        workspace_id: uuid.UUID,
        name: str = "Suspension Opaline",
        mime_type: str = "image/jpeg",
        alt_text: str | None = None,
    ) -> StoredMedia:
        """Add a media to the library of a workspace."""
        media = StoredMedia(
            id=uuid.uuid4(),
            name=name,
            mime_type=mime_type,
            size=2_457_600,
            alt_text=alt_text,
            key=f"{workspace_id}/{uuid.uuid4()}.jpg",
            created_at=START,
        )
        self.media.append((workspace_id, media))
        return media

    def add_account(
        self,
        *,
        workspace_id: uuid.UUID,
        network: Network,
        display_name: str = "Maison Lumen",
        handle: str = "@maisonlumen",
        status: AccountStatus = AccountStatus.CONNECTED,
        expires_at: datetime | None = None,
        settings: AccountSettings | None = None,
    ) -> FakeSocialAccount:
        """Connect a social account to a workspace, with the end of its token and its settings
        if any."""
        account = FakeSocialAccount(
            id=uuid.uuid4(),
            workspace_id=workspace_id,
            network=network,
            display_name=display_name,
            handle=handle,
            status=status,
            expires_at=expires_at,
            settings=settings or AccountSettings(),
        )
        self.accounts.append(account)
        return account

    def add_post(
        self,
        *,
        workspace_id: uuid.UUID,
        author: FakeUser | None = None,
        title: str | None = "Live depuis l’atelier",
        body: str = "Rendez-vous jeudi à 17 h 30.",
        status: PostStatus = PostStatus.DRAFT,
        scheduled_at: datetime | None = None,
        accounts: Collection[FakeSocialAccount] = (),
        updated_at: datetime,
        thread: Collection[str] = (),
        repeat_rule: RepeatRule | None = None,
        media: Collection[StoredMedia] = (),
    ) -> FakePost:
        """Save a post of a workspace."""
        post = FakePost(
            id=uuid.uuid4(),
            workspace_id=workspace_id,
            author=None if author is None else PostAuthor(id=author.id, name=author.name),
            title=title,
            body=body,
            status=status,
            scheduled_at=scheduled_at,
            account_ids=[account.id for account in accounts],
            created_at=updated_at,
            updated_at=updated_at,
            thread=list(thread),
            repeat_rule=repeat_rule,
            media_ids=[item.id for item in media],
        )
        self.posts.append(post)
        return post

    def by_id(self, post_id: uuid.UUID) -> FakePost | None:
        """Return the post of an id, whatever its workspace, or none."""
        return next((post for post in self.posts if post.id == post_id), None)

    def stored(self, post: FakePost) -> StoredPost:
        """Return a post as the repository finds it."""
        accounts = {account.id: account for account in self.accounts}
        targets = sorted(
            (
                StoredTarget(
                    account_id=account.id,
                    network=account.network,
                    display_name=account.display_name,
                    handle=account.handle,
                    status=post.target_statuses.get(account.id, TargetStatus.PENDING),
                    published_at=post.published_at.get(account.id),
                    attempts=post.attempts.get(account.id, 0),
                    requires_review=account.settings.requires_review,
                    signature=account.settings.signature,
                )
                for account in (accounts[account_id] for account_id in post.account_ids)
            ),
            key=lambda target: (NETWORK_ORDER.index(target.network), target.display_name),
        )
        library = {media.id: media for _, media in self.media}
        return StoredPost(
            id=post.id,
            title=post.title,
            body=post.body,
            status=post.status,
            scheduled_at=post.scheduled_at,
            repeat_rule=post.repeat_rule,
            author=post.author,
            thread=tuple(post.thread),
            targets=tuple(targets),
            created_at=post.created_at,
            updated_at=post.updated_at,
            media=tuple(library[media_id] for media_id in post.media_ids),
        )

    def keeps(self, *, post: FakePost, filters: PostFilters) -> bool:
        """Return whether the filters keep a post."""
        if filters.statuses and post.status not in filters.statuses:
            return False
        if filters.networks:
            networks = {
                account.network for account in self.accounts if account.id in post.account_ids
            }
            if not networks & filters.networks:
                return False
        if filters.scheduled_within is not None:
            period = filters.scheduled_within
            is_within = (
                post.scheduled_at is not None and period.start <= post.scheduled_at < period.end
            )
            if not is_within:
                return False
        if filters.query is None:
            return True
        texts = [post.title, post.body, *post.thread]
        return any(holds(text, filters.query) for text in texts)

    async def search(self, *, workspace_id: uuid.UUID, filters: PostFilters) -> list[StoredPost]:
        found = [
            post
            for post in self.posts
            if post.workspace_id == workspace_id and self.keeps(post=post, filters=filters)
        ]
        found.sort(key=lambda post: post.updated_at, reverse=True)
        if filters.sort is PostSort.SCHEDULED:
            # Stable sort: the posts of one date stay the last changed first.
            found.sort(key=lambda post: (post.scheduled_at is None, post.scheduled_at or START))
        return [self.stored(post) for post in found]

    async def list_texts_with_hashtags(self, workspace_id: uuid.UUID) -> list[tuple[str, ...]]:
        found = [
            tuple(text for text in (post.body, *post.thread) if "#" in text)
            for post in self.posts
            if post.workspace_id == workspace_id
        ]
        return [texts for texts in found if texts]

    async def find(self, *, workspace_id: uuid.UUID, post_id: uuid.UUID) -> StoredPost | None:
        post = self.by_id(post_id)
        if post is None or post.workspace_id != workspace_id:
            return None
        return self.stored(post)

    async def find_status_for_update(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> PostStatus | None:
        post = self.by_id(post_id)
        if post is None or post.workspace_id != workspace_id:
            return None
        self.locked.append(post_id)
        return post.status

    async def find_account_ids(
        self, *, workspace_id: uuid.UUID, account_ids: Collection[uuid.UUID]
    ) -> frozenset[uuid.UUID]:
        return frozenset(
            account.id
            for account in self.accounts
            if account.workspace_id == workspace_id
            and account.id in account_ids
            and account.is_listed
        )

    def has_waiting_target(self, *, post: FakePost, account_id: uuid.UUID) -> bool:
        """Whether a post has a target on an account that is not published."""
        status = post.target_statuses.get(account_id, TargetStatus.PENDING)
        return account_id in post.account_ids and status is not TargetStatus.PUBLISHED

    async def find_posts_on_account_for_update(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> list[tuple[uuid.UUID, PostStatus]]:
        found = sorted(
            (
                post
                for post in self.posts
                if post.workspace_id == workspace_id
                and self.has_waiting_target(post=post, account_id=account_id)
            ),
            key=lambda post: post.id,
        )
        self.locked.extend(post.id for post in found)
        return [(post.id, post.status) for post in found]

    async def remove_account_targets(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> None:
        for post in self.posts:
            is_removed = post.workspace_id == workspace_id and self.has_waiting_target(
                post=post, account_id=account_id
            )
            if is_removed:
                post.account_ids.remove(account_id)
                post.target_statuses.pop(account_id, None)

    async def find_media_ids(
        self, *, workspace_id: uuid.UUID, media_ids: Collection[uuid.UUID]
    ) -> frozenset[uuid.UUID]:
        return frozenset(
            media.id
            for owner, media in self.media
            if owner == workspace_id and media.id in media_ids
        )

    async def create(
        self, *, workspace_id: uuid.UUID, author_id: uuid.UUID, post: NewPost, now: datetime
    ) -> uuid.UUID:
        user = self.members.by_id(author_id)
        saved = FakePost(
            id=uuid.uuid4(),
            workspace_id=workspace_id,
            author=None if user is None else PostAuthor(id=user.id, name=user.name),
            title=post.title,
            body=post.body,
            status=PostStatus.DRAFT,
            scheduled_at=post.scheduled_at,
            account_ids=list(post.account_ids),
            created_at=now,
            updated_at=now,
            repeat_rule=post.repeat_rule,
            thread=list(post.thread),
            media_ids=list(post.media_ids),
        )
        self.posts.append(saved)
        return saved.id

    async def update(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, changes: PostChanges, now: datetime
    ) -> None:
        post = self.by_id(post_id)
        assert post is not None
        assert post.workspace_id == workspace_id
        if changes.title is not KEEP:
            post.title = changes.title
        if changes.body is not KEEP:
            post.body = changes.body
        if changes.scheduled_at is not KEEP:
            post.scheduled_at = changes.scheduled_at
        if changes.account_ids is not KEEP:
            post.account_ids = list(changes.account_ids)
        if changes.repeat_rule is not KEEP:
            post.repeat_rule = changes.repeat_rule
        if changes.thread is not KEEP:
            post.thread = list(changes.thread)
        if changes.media_ids is not KEEP:
            post.media_ids = list(changes.media_ids)
        post.updated_at = now

    async def schedule(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        scheduled_at: datetime,
        now: datetime,
    ) -> None:
        post = self.by_id(post_id)
        assert post is not None
        assert post.workspace_id == workspace_id
        post.status = PostStatus.SCHEDULED
        post.scheduled_at = scheduled_at
        post.updated_at = now

    async def save_date(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        scheduled_at: datetime,
        now: datetime,
    ) -> None:
        post = self.by_id(post_id)
        assert post is not None
        assert post.workspace_id == workspace_id
        post.scheduled_at, post.updated_at = scheduled_at, now

    async def save_status(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, status: PostStatus, now: datetime
    ) -> None:
        post = self.by_id(post_id)
        assert post is not None
        assert post.workspace_id == workspace_id
        post.status, post.updated_at = status, now

    async def reset_failed_targets(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, now: datetime
    ) -> list[uuid.UUID]:
        post = self.by_id(post_id)
        assert post is not None
        assert post.workspace_id == workspace_id
        failed = [
            account_id
            for account_id in post.account_ids
            if post.target_statuses.get(account_id) is TargetStatus.FAILED
        ]
        for account_id in failed:
            post.target_statuses[account_id] = TargetStatus.PENDING
        return failed

    async def list_for_workspace(self, workspace_id: uuid.UUID) -> list[StoredSocialAccount]:
        found = [
            account.stored()
            for account in self.accounts
            if account.workspace_id == workspace_id and account.is_listed
        ]
        return sorted(
            found,
            key=lambda account: (NETWORK_ORDER.index(account.network), account.display_name),
        )

    async def count_activity(
        self, *, workspace_id: uuid.UUID, published_since: datetime
    ) -> dict[uuid.UUID, AccountActivity]:
        published: dict[uuid.UUID, int] = {}
        scheduled: dict[uuid.UUID, int] = {}
        for post in self.posts:
            if post.workspace_id != workspace_id:
                continue
            for account_id in post.account_ids:
                status = post.target_statuses.get(account_id, TargetStatus.PENDING)
                published_at = post.published_at.get(account_id)
                if published_at is not None and published_at >= published_since:
                    published[account_id] = published.get(account_id, 0) + 1
                is_waiting = post.status is PostStatus.SCHEDULED and status is TargetStatus.PENDING
                if is_waiting:
                    scheduled[account_id] = scheduled.get(account_id, 0) + 1
        return {
            account_id: AccountActivity(
                published=published.get(account_id, 0), scheduled=scheduled.get(account_id, 0)
            )
            for account_id in published.keys() | scheduled.keys()
        }

    def publish_target(
        self, post: FakePost, account: FakeSocialAccount, *, published_at: datetime
    ) -> None:
        """Mark the target of a post on an account as published at a time."""
        post.target_statuses[account.id] = TargetStatus.PUBLISHED
        post.published_at[account.id] = published_at

    async def find_account(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> StoredSocialAccount | None:
        account = self.account_in(workspace_id=workspace_id, account_id=account_id)
        return None if account is None or not account.is_listed else account.stored()

    async def save_settings(
        self,
        *,
        workspace_id: uuid.UUID,
        account_id: uuid.UUID,
        display_name: str,
        settings: AccountSettings,
        now: datetime,
    ) -> None:
        account = self.account_in(workspace_id=workspace_id, account_id=account_id)
        assert account is not None
        account.display_name, account.settings, account.updated_at = display_name, settings, now

    async def disconnect(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID, now: datetime
    ) -> None:
        account = self.account_in(workspace_id=workspace_id, account_id=account_id)
        assert account is not None
        account.status = AccountStatus.DISCONNECTED
        account.token_encrypted, account.expires_at, account.updated_at = None, None, now

    def account_in(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID | None
    ) -> FakeSocialAccount | None:
        """Return the account of an id in a workspace, or none."""
        return next(
            (
                account
                for account in self.accounts
                if account.id == account_id and account.workspace_id == workspace_id
            ),
            None,
        )

    async def save_grant(
        self,
        *,
        workspace_id: uuid.UUID,
        network: Network,
        account_id: uuid.UUID | None,
        grant: GrantedAccount,
        token_encrypted: bytes,
        now: datetime,
    ) -> uuid.UUID:
        account = self.account_in(workspace_id=workspace_id, account_id=account_id)
        if account is None:
            account = next(
                (
                    known
                    for known in self.accounts
                    if (known.workspace_id, known.network, known.handle)
                    == (workspace_id, network, grant.handle)
                ),
                None,
            )
            if account is None:
                account = self.add_account(
                    workspace_id=workspace_id,
                    network=network,
                    display_name=grant.display_name,
                    handle=grant.handle,
                )
        account.token_encrypted = token_encrypted
        account.expires_at = grant.expires_at
        account.status = AccountStatus.CONNECTED
        return account.id

    async def save_submission(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, submitter_id: uuid.UUID, now: datetime
    ) -> None:
        post = self.by_id(post_id)
        assert post is not None
        assert post.workspace_id == workspace_id
        post.events.append(
            PostEvent(kind=PostEventKind.SUBMITTED, member=self.member(submitter_id), at=now)
        )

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
        post = self.by_id(post_id)
        assert post is not None
        assert post.workspace_id == workspace_id
        post.events.append(
            PostEvent(
                kind=PostEventKind(decision.value),
                member=self.member(reviewer_id),
                at=now,
                comment=comment,
            )
        )
        post.reviews.append(
            StoredReview(
                id=uuid.uuid4(), reviewer_id=reviewer_id, decision=decision, decided_at=now
            )
        )

    async def list_review_events(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> list[PostEvent]:
        post = self.by_id(post_id)
        if post is None or post.workspace_id != workspace_id:
            return []
        return sorted(post.events, key=lambda event: event.at)

    async def find_last_review(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> StoredReview | None:
        post = self.by_id(post_id)
        if post is None or post.workspace_id != workspace_id or not post.reviews:
            return None
        return max(post.reviews, key=lambda review: review.decided_at)

    async def delete_review(self, *, workspace_id: uuid.UUID, review_id: uuid.UUID) -> None:
        for post in self.posts:
            review = next((review for review in post.reviews if review.id == review_id), None)
            if review is None or post.workspace_id != workspace_id:
                continue
            post.reviews.remove(review)
            post.events = [
                event
                for event in post.events
                if (event.kind.value, event.at) != (review.decision.value, review.decided_at)
            ]

    def member(self, user_id: uuid.UUID) -> PostAuthor | None:
        """Return a user of the doubles as the member of an event, or none once deleted."""
        user = self.members.by_id(user_id)
        return None if user is None else PostAuthor(id=user.id, name=user.name)

    async def delete(self, *, workspace_id: uuid.UUID, post_id: uuid.UUID) -> None:
        self.posts = [
            post for post in self.posts if post.id != post_id or post.workspace_id != workspace_id
        ]


@dataclass
class FakePostServices:
    """Doubles of a test of the posts, on the accounts of the doubles of the authentication."""

    auth: FakeServices = field(default_factory=FakeServices)
    posts: InMemoryPosts = field(init=False)

    def __post_init__(self) -> None:
        self.posts = InMemoryPosts(members=self.auth.accounts)

    @property
    def services(self) -> PostServices:
        """Services of the use cases of the posts, on these doubles."""
        return PostServices(
            posts=self.posts,
            members=self.auth.accounts,
            jobs=self.auth.jobs,
            clock=self.auth.clock,
            unit_of_work=self.auth.unit_of_work,
        )

    @property
    def account_services(self) -> AccountServices:
        """Services of the use cases of the social accounts, on these doubles."""
        return AccountServices(
            accounts=self.posts,
            members=self.auth.accounts,
            posts=self.posts,
            jobs=self.auth.jobs,
            clock=self.auth.clock,
            unit_of_work=self.auth.unit_of_work,
        )

    def add_member(
        self,
        *,
        email: str,
        workspace_id: uuid.UUID,
        role: Role,
        name: str = "Hugo Martin",
        requires_review: bool = False,
    ) -> FakeUser:
        """Add a user who joins an existing workspace with a role, whose posts go through a
        review when asked."""
        user = self.auth.accounts.add_user(email=email, workspace=None)
        user.name = name
        user.workspaces.append((workspace_id, "Maison Lumen", role))
        user.requires_review = requires_review
        return user


def workspace_of(user: FakeUser) -> uuid.UUID:
    """Return the id of the first workspace of a user of the doubles."""
    return user.workspaces[0][0]


def caller_of(user: FakeUser) -> AccessClaims:
    """Return what an access token of a user tells."""
    return AccessClaims(user_id=user.id, session_id=uuid.uuid4())


def titles(posts: Sequence[StoredPost]) -> list[str | None]:
    """Return the titles of the posts, in their order."""
    return [post.title for post in posts]
