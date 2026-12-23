"""In-memory doubles of the publishing: targets, posts and a connector that records its calls.

The posts are scheduled at `START`, the time of the clock at the start of each test."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime

from fanal.application.publishing.ports import (
    FailureNotice,
    PublishedPost,
    PublishError,
    PublishMedia,
    PublishRequest,
    RepeatedPost,
    Repetition,
    TargetKey,
    TargetToPublish,
)
from fanal.domain.posts import PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from tests.application.auth.fakes import START

WORKSPACE_ID = uuid.UUID("0b6f3c1e-7d4a-4c2b-9e8f-1a2b3c4d5e6f")
"""Workspace of the posts of the doubles."""

WORKSPACE_NAME = "Maison Lumen"
"""Name of that workspace."""


@dataclass
class FakeTarget:
    """Target of `InMemoryPublishing`."""

    key: TargetKey
    id: uuid.UUID = field(default_factory=uuid.uuid4)
    network: Network = Network.X
    handle: str = "@maisonlumen"
    status: TargetStatus = TargetStatus.PENDING
    account_status: AccountStatus = AccountStatus.CONNECTED
    account_expires_at: datetime | None = None
    signature: str = ""
    external_id: str | None = None
    published_at: datetime | None = None
    last_error: str | None = None
    attempts: int = 0
    first_attempt_at: datetime | None = None
    last_attempt_at: datetime | None = None

    def count_try(self, tried_at: datetime) -> None:
        """Count one more try, started at `tried_at`."""
        self.attempts += 1
        self.first_attempt_at = self.first_attempt_at or tried_at
        self.last_attempt_at = tried_at


@dataclass
class FakePost:
    """Post of `InMemoryPublishing`."""

    id: uuid.UUID
    status: PostStatus
    body: str
    thread: tuple[str, ...] = ()
    media: tuple[PublishMedia, ...] = ()
    scheduled_at: datetime | None = START
    repeat_rule: RepeatRule | None = None
    time_zone: str | None = "Europe/Paris"
    """Time zone of the author; none once they deleted their account."""
    title: str | None = "Arrivage du jeudi"
    author_id: uuid.UUID = field(default_factory=uuid.uuid4)
    author_email: str | None = "camille@maisonlumen.fr"
    """Address of the author; none once they deleted their account."""
    author_name: str = "Camille Roux"
    created_at: datetime | None = None
    updated_at: datetime | None = None


@dataclass
class InMemoryPublishing:
    """Posts and their targets in lists, with the keys of the targets locked."""

    posts: list[FakePost] = field(default_factory=list)
    targets: list[FakeTarget] = field(default_factory=list)
    locked: list[TargetKey] = field(default_factory=list)

    def add_post(
        self,
        *,
        networks: tuple[Network, ...] = (Network.X,),
        status: PostStatus = PostStatus.SCHEDULED,
        body: str = "Nos suspensions arrivent jeudi.",
        thread: tuple[str, ...] = (),
        media: tuple[PublishMedia, ...] = (),
        scheduled_at: datetime | None = START,
        repeat_rule: RepeatRule | None = None,
        time_zone: str | None = "Europe/Paris",
    ) -> list[FakeTarget]:
        """Add a post with one target per network, and return its targets."""
        post = FakePost(
            id=uuid.uuid4(),
            status=status,
            body=body,
            thread=thread,
            media=media,
            scheduled_at=scheduled_at,
            repeat_rule=repeat_rule,
            time_zone=time_zone,
        )
        self.posts.append(post)
        targets = [
            FakeTarget(
                key=TargetKey(workspace_id=WORKSPACE_ID, post_id=post.id, account_id=uuid.uuid4()),
                network=network,
            )
            for network in networks
        ]
        self.targets.extend(targets)
        return targets

    def targets_of(self, post: FakePost) -> list[FakeTarget]:
        """Return the targets of a post, in the order they were added."""
        return [target for target in self.targets if target.key.post_id == post.id]

    def post_of(self, target: FakeTarget) -> FakePost:
        """Return the post of a target."""
        return next(post for post in self.posts if post.id == target.key.post_id)

    async def find_target_for_update(self, key: TargetKey) -> TargetToPublish | None:
        self.locked.append(key)
        target = next((target for target in self.targets if target.key == key), None)
        post = next((post for post in self.posts if post.id == key.post_id), None)
        if target is None or post is None:
            return None
        return TargetToPublish(
            id=target.id,
            post_id=post.id,
            post_status=post.status,
            status=target.status,
            network=target.network,
            handle=target.handle,
            body=post.body,
            thread=post.thread,
            media=post.media,
            account_status=target.account_status,
            account_expires_at=target.account_expires_at,
            signature=target.signature,
        )

    async def save_published(
        self,
        *,
        target_id: uuid.UUID,
        external_id: str,
        published_at: datetime,
        tried_at: datetime,
    ) -> None:
        target = self._by_id(target_id)
        target.status, target.external_id = TargetStatus.PUBLISHED, external_id
        target.published_at, target.last_error = published_at, None
        target.count_try(tried_at)

    async def save_failure(
        self, *, target_id: uuid.UUID, answer: str | None, is_final: bool, tried_at: datetime
    ) -> None:
        target = self._by_id(target_id)
        target.status = TargetStatus.FAILED if is_final else TargetStatus.PENDING
        target.last_error = answer
        target.count_try(tried_at)

    async def list_target_statuses(self, post_id: uuid.UUID) -> list[TargetStatus]:
        return [target.status for target in self.targets if target.key.post_id == post_id]

    async def save_post_status(
        self, *, post_id: uuid.UUID, status: PostStatus, now: datetime
    ) -> None:
        post = next(post for post in self.posts if post.id == post_id)
        post.status, post.updated_at = status, now

    async def find_failure_notice(self, post_id: uuid.UUID) -> FailureNotice | None:
        post = next(post for post in self.posts if post.id == post_id)
        if post.author_email is None:
            return None
        failed = [
            target.network
            for target in self.targets_of(post)
            if target.status is TargetStatus.FAILED
        ]
        return FailureNotice(
            workspace_id=WORKSPACE_ID,
            workspace_name=WORKSPACE_NAME,
            author_id=post.author_id,
            email=post.author_email,
            name=post.author_name,
            title=post.title,
            body=post.body,
            networks=tuple(sorted(failed, key=list(Network).index)),
        )

    async def find_repetition(self, post_id: uuid.UUID) -> Repetition | None:
        post = next(post for post in self.posts if post.id == post_id)
        if post.repeat_rule is not RepeatRule.DAILY or post.scheduled_at is None:
            return None
        return Repetition(scheduled_at=post.scheduled_at, time_zone=post.time_zone)

    async def save_repetition(
        self, *, post_id: uuid.UUID, scheduled_at: datetime, time_zone: str | None, now: datetime
    ) -> RepeatedPost:
        post = next(post for post in self.posts if post.id == post_id)
        copy = FakePost(
            id=uuid.uuid4(),
            status=PostStatus.SCHEDULED,
            body=post.body,
            thread=post.thread,
            media=post.media,
            scheduled_at=scheduled_at,
            repeat_rule=post.repeat_rule,
            time_zone=time_zone,
            created_at=now,
            updated_at=now,
        )
        self.posts.append(copy)
        targets = [
            FakeTarget(
                key=TargetKey(
                    workspace_id=target.key.workspace_id,
                    post_id=copy.id,
                    account_id=target.key.account_id,
                ),
                network=target.network,
                handle=target.handle,
                account_status=target.account_status,
                account_expires_at=target.account_expires_at,
            )
            for target in self.targets_of(post)
        ]
        self.targets.extend(targets)
        return RepeatedPost(
            id=copy.id,
            workspace_id=WORKSPACE_ID,
            account_ids=tuple(target.key.account_id for target in targets),
        )

    def _by_id(self, target_id: uuid.UUID) -> FakeTarget:
        return next(target for target in self.targets if target.id == target_id)


@dataclass
class RecordingPublisher:
    """Connector that keeps the requests, refuses the networks it is told, or breaks."""

    requests: list[PublishRequest] = field(default_factory=list)
    refusing: set[Network] = field(default_factory=set)
    refusals_left: int = 0
    """Tries to refuse before publishing, whatever the network."""
    crash: Exception | None = None
    """Error to raise instead of answering, such as a bug of a connector."""

    async def publish(self, request: PublishRequest) -> PublishedPost:
        self.requests.append(request)
        if self.crash is not None:
            raise self.crash
        if self.refusals_left > 0:
            self.refusals_left -= 1
            raise PublishError("X a refusé la publication : réessayez plus tard.")
        if request.network in self.refusing:
            raise PublishError(f"{request.network} a refusé la publication.")
        return PublishedPost(external_id=f"ext-{request.idempotency_key}")
