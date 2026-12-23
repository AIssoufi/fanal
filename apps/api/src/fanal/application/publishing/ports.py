"""What publishing a target needs from the outside, as interfaces, and the records they
exchange."""

import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Protocol

from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network


@dataclass(frozen=True)
class PublishMedia:
    """Image or video that a post shows, in its order."""

    key: str
    """Key of the file in the storage."""
    mime_type: str
    alt_text: str | None
    """Description for the people who cannot see the image; none for a video."""


@dataclass(frozen=True)
class PublishRequest:
    """A post to publish on one social account."""

    idempotency_key: uuid.UUID
    """Key of the target, the same at each try: a network that already took it answers its post
    instead of publishing it twice."""
    network: Network
    handle: str
    """Handle of the account on the network."""
    body: str
    thread: tuple[str, ...]
    """Next messages, published after the body as a thread."""
    media: tuple[PublishMedia, ...]


@dataclass(frozen=True)
class PublishedPost:
    """What a network answers once it published a post."""

    external_id: str
    """Id of the post on the network."""


class PublishError(Exception):
    """A network refused the post, or could not be reached: the job tries again later.

    Its message is the answer of the network, which the failure screen shows to the team. A
    connector may give another answer to keep while the job tries again, such as one that says
    that Fanal tries again: the last try keeps the message alone.
    """

    def __init__(self, answer: str, *, answer_while_retrying: str | None = None) -> None:
        """Keep the answer of the network, and the one to keep while the job tries again.

        Args:
            answer: Answer of the network, kept after the last try.
            answer_while_retrying: Answer kept while the job tries again; `answer` without it.
        """
        super().__init__(answer)
        self.answer_while_retrying = answer_while_retrying

    def answer_for(self, *, is_final: bool) -> str:
        """Return the answer to keep after this try: the message alone after the last one."""
        if is_final or self.answer_while_retrying is None:
            return str(self)
        return self.answer_while_retrying


class Publisher(Protocol):
    """Connector of the networks: the Simulator, which plays every network."""

    async def publish(self, request: PublishRequest) -> PublishedPost:
        """Publish a post on one account, and return its id on the network.

        Raises:
            PublishError: When the network refuses the post or cannot be reached.
        """
        ...


@dataclass(frozen=True)
class TargetKey:
    """A post on one social account, as a `publish_target` job names it."""

    workspace_id: uuid.UUID
    post_id: uuid.UUID
    account_id: uuid.UUID


@dataclass(frozen=True)
class TargetToPublish:
    """A target as the dispatcher reads it, with its post and its account."""

    id: uuid.UUID
    """Id of the target, its idempotency key."""
    post_id: uuid.UUID
    post_status: PostStatus
    status: TargetStatus
    network: Network
    handle: str
    body: str
    thread: tuple[str, ...]
    media: tuple[PublishMedia, ...]
    account_status: AccountStatus = AccountStatus.CONNECTED
    """Status the account was saved with."""
    account_expires_at: datetime | None = None
    """End of the token of the account, after which the post cannot go out on it; none when
    the token lasts."""
    signature: str = ""
    """Signature of the account, added at the end of the text of the post."""


@dataclass(frozen=True)
class Repetition:
    """A daily post, as its next post is planned from it."""

    scheduled_at: datetime
    time_zone: str | None
    """Time zone in which the post keeps its time of the day: that of its author, or the one they
    had when they deleted their account; none when nothing tells it."""


@dataclass(frozen=True)
class RepeatedPost:
    """Post that a repetition scheduled, with what the jobs of its targets name."""

    id: uuid.UUID
    workspace_id: uuid.UUID
    account_ids: tuple[uuid.UUID, ...]


@dataclass(frozen=True)
class FailureNotice:
    """What the author of a failed post is told, and where."""

    workspace_id: uuid.UUID
    workspace_name: str
    """Name of the workspace of the post, which the reason of the e-mail names."""
    author_id: uuid.UUID
    """Account of the author."""
    email: str
    """Address of the author."""
    name: str
    """Name of the author."""
    title: str | None
    body: str
    networks: tuple[Network, ...]
    """Networks that refused the post, in their order."""


class PublishingRepository(Protocol):
    """Targets and posts, as the dispatcher reads and settles them."""

    async def find_target_for_update(self, key: TargetKey) -> TargetToPublish | None:
        """Return a target with its post and its account, the post and the target locked until
        the end of the transaction, or none when the post or the account is gone.

        Locking the post makes the jobs of its targets run one after the other, so that the last
        one sees every status when it settles the post.
        """
        ...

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
        ...

    async def save_failure(
        self, *, target_id: uuid.UUID, answer: str | None, is_final: bool, tried_at: datetime
    ) -> None:
        """Record the answer of the network to a try that failed, and count the try that started
        at `tried_at`; a final failure makes the target failed, otherwise it stays pending for
        its next try."""
        ...

    async def list_target_statuses(self, post_id: uuid.UUID) -> list[TargetStatus]:
        """Return the status of every target of a post."""
        ...

    async def save_post_status(
        self, *, post_id: uuid.UUID, status: PostStatus, now: datetime
    ) -> None:
        """Change the status of a post, changed at `now`."""
        ...

    async def find_failure_notice(self, post_id: uuid.UUID) -> FailureNotice | None:
        """Return what the author of a failed post is told, or none once they deleted their
        account."""
        ...

    async def find_repetition(self, post_id: uuid.UUID) -> Repetition | None:
        """Return how a daily post repeats, or none for a post that does not repeat or has no
        date."""
        ...

    async def save_repetition(
        self, *, post_id: uuid.UUID, scheduled_at: datetime, time_zone: str | None, now: datetime
    ) -> RepeatedPost:
        """Save the next post of a daily post, written at `now`: its title, text, thread, media,
        author and repetition, scheduled for `scheduled_at`, with a pending target per account
        of the post. It keeps `time_zone` for the day when its author has no account left."""
        ...
