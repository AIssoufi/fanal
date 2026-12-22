"""What the use cases of the posts read, write and depend on."""

import uuid
from collections.abc import Collection
from dataclasses import dataclass
from datetime import datetime
from enum import Enum
from typing import Final, Protocol

from fanal.application.auth.ports import Clock, UnitOfWork
from fanal.application.jobs.ports import JobQueue
from fanal.application.media.ports import StoredMedia
from fanal.application.members import MemberDirectory
from fanal.domain.mentions import MentionableAccount
from fanal.domain.posts import (
    PostEventKind,
    PostSort,
    PostStatus,
    RepeatRule,
    ReviewDecision,
    TargetStatus,
)
from fanal.domain.social_accounts import Network


@dataclass(frozen=True)
class PostAuthor:
    """Member who wrote a post."""

    id: uuid.UUID
    name: str


@dataclass(frozen=True)
class PostEvent:
    """Something that happened to a post, which its history tells."""

    kind: PostEventKind
    member: PostAuthor | None
    """Member who did it, or none once they deleted their account."""
    at: datetime
    comment: str | None = None
    """Comment of an admin who asked for changes; none for the other events."""


@dataclass(frozen=True)
class PostHistory:
    """What happened to a post, and whether the caller may still cancel its last decision."""

    events: list[PostEvent]
    """Events of the post, the latest first, down to the writing of its draft."""
    can_cancel_decision: bool
    """Whether the caller took the last decision, as an admin, and the post has not moved since:
    « Annuler ma décision » of the Review screen."""


@dataclass(frozen=True)
class StoredReview:
    """Decision of an admin on a post, as kept."""

    id: uuid.UUID
    reviewer_id: uuid.UUID | None
    """Admin who decided, or none once they deleted their account."""
    decision: ReviewDecision
    decided_at: datetime


@dataclass(frozen=True)
class StoredTarget:
    """Social account that a post goes out on, and how it went there."""

    account_id: uuid.UUID
    network: Network
    display_name: str
    """Name of the account on the network, such as "Maison Lumen"."""
    handle: str
    """Handle of the account on the network, such as "@maisonlumen"."""
    status: TargetStatus
    published_at: datetime | None = None
    network_answer: str | None = None
    """Last answer of the network to a try that failed, kept until the target is published."""
    attempts: int = 0
    """Tries since the post last went out, or was sent again."""
    first_attempt_at: datetime | None = None
    last_attempt_at: datetime | None = None
    requires_review: bool = False
    """Whether the settings of the account ask a review of the posts of the editors on it."""
    signature: str = ""
    """Signature of the account, added at the end of the text of the post on it."""


@dataclass(frozen=True)
class StoredPost:
    """Post of a workspace, with its thread, its targets and its media."""

    id: uuid.UUID
    title: str | None
    body: str
    status: PostStatus
    scheduled_at: datetime | None
    """Planned date, kept on a draft too; none for a post without a date."""
    repeat_rule: RepeatRule | None
    author: PostAuthor | None
    """Author, or none once they deleted their account."""
    thread: tuple[str, ...]
    """Next messages of a thread, after the body, in their order."""
    targets: tuple[StoredTarget, ...]
    """Accounts of the post, in the order of the networks of the design system."""
    created_at: datetime
    updated_at: datetime
    media: tuple[StoredMedia, ...] = ()
    """Media of the library that the post shows, in their order."""


@dataclass(frozen=True)
class Period:
    """Moments from `start`, included, to `end`, excluded."""

    start: datetime
    end: datetime


@dataclass(frozen=True)
class PostFilters:
    """Which posts of a workspace a list shows, and in which order."""

    statuses: frozenset[PostStatus] = frozenset()
    """Statuses to keep; every status when empty."""
    networks: frozenset[Network] = frozenset()
    """Networks that a post must go out on one of, by one of its accounts at least; any when
    empty."""
    scheduled_within: Period | None = None
    """Period that the planned date of a post must fall in; any date, or none, when none."""
    query: str | None = None
    """Text that the title, the body or a message of the thread must hold, whatever the case;
    none for any text."""
    sort: PostSort = PostSort.UPDATED


@dataclass(frozen=True)
class NewPost:
    """Values of a new post, written as a draft."""

    title: str | None
    body: str
    scheduled_at: datetime | None
    account_ids: tuple[uuid.UUID, ...]
    """Social accounts of the workspace that the post will go out on."""
    repeat_rule: RepeatRule | None = None
    """How the post comes back after its publication; none for a single one."""
    thread: tuple[str, ...] = ()
    """Next messages of a thread, after the body, in their order; empty for a single post."""
    media_ids: tuple[uuid.UUID, ...] = ()
    """Media of the library of the workspace that the post shows, in their order."""


class Keep(Enum):
    """Marks a value that a change leaves as it is."""

    KEEP = "keep"


KEEP: Final = Keep.KEEP
"""Value of a field of `PostChanges` that keeps its current value."""


@dataclass(frozen=True)
class PostChanges:
    """New values of a post: `KEEP` leaves a value as it is, none clears a title, a date or a
    repetition, an empty thread makes the post a single one, and no media leaves it without."""

    title: str | Keep | None = KEEP
    body: str | Keep = KEEP
    scheduled_at: datetime | Keep | None = KEEP
    account_ids: tuple[uuid.UUID, ...] | Keep = KEEP
    repeat_rule: RepeatRule | Keep | None = KEEP
    thread: tuple[str, ...] | Keep = KEEP
    """Next messages of a thread, after the body, in their order: they replace the old ones."""
    media_ids: tuple[uuid.UUID, ...] | Keep = KEEP
    """Media of the post, in their order: they replace the old ones."""


class PostRepository(Protocol):
    """Posts of the workspaces, their threads, their targets and their media."""

    async def search(self, *, workspace_id: uuid.UUID, filters: PostFilters) -> list[StoredPost]:
        """Return the posts of a workspace that the filters keep, in their order."""
        ...

    async def list_texts_with_hashtags(self, workspace_id: uuid.UUID) -> list[tuple[str, ...]]:
        """Return the texts of each post of a workspace, whatever its status, that may hold a
        hashtag: its body and the messages of its thread that hold a `#`. A post without any is
        left out."""
        ...

    async def find(self, *, workspace_id: uuid.UUID, post_id: uuid.UUID) -> StoredPost | None:
        """Return a post of a workspace, or none when the workspace has no post of this id."""
        ...

    async def find_status_for_update(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> PostStatus | None:
        """Return the status of a post of a workspace, locked until the end of the transaction,
        so that two changes run one after the other; none when the workspace has no such post."""
        ...

    async def find_account_ids(
        self, *, workspace_id: uuid.UUID, account_ids: Collection[uuid.UUID]
    ) -> frozenset[uuid.UUID]:
        """Return the ids among `account_ids` of the social accounts of the workspace, but the
        disconnected ones."""
        ...

    async def find_media_ids(
        self, *, workspace_id: uuid.UUID, media_ids: Collection[uuid.UUID]
    ) -> frozenset[uuid.UUID]:
        """Return the ids among `media_ids` of the media of the library of the workspace."""
        ...

    async def create(
        self, *, workspace_id: uuid.UUID, author_id: uuid.UUID, post: NewPost, now: datetime
    ) -> uuid.UUID:
        """Save a new draft written at `now`, with one target per account and its media in
        their order, and return its id."""
        ...

    async def update(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, changes: PostChanges, now: datetime
    ) -> None:
        """Apply the changes to a post, changed at `now`. New accounts replace the targets, and
        new media the old ones."""
        ...

    async def delete(self, *, workspace_id: uuid.UUID, post_id: uuid.UUID) -> None:
        """Delete a post of a workspace, with its thread, its targets, its media links and its
        reviews."""
        ...

    async def schedule(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        scheduled_at: datetime,
        now: datetime,
    ) -> None:
        """Make a post of a workspace scheduled for `scheduled_at`, changed at `now`."""
        ...

    async def save_date(
        self,
        *,
        workspace_id: uuid.UUID,
        post_id: uuid.UUID,
        scheduled_at: datetime,
        now: datetime,
    ) -> None:
        """Change the planned date of a post of a workspace, changed at `now`; its status
        stays."""
        ...

    async def save_status(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, status: PostStatus, now: datetime
    ) -> None:
        """Change the status of a post of a workspace, changed at `now`."""
        ...

    async def reset_failed_targets(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, now: datetime
    ) -> list[uuid.UUID]:
        """Make the failed targets of a post pending again and return their accounts, and start
        the tries of every target not yet published over. Each keeps the last answer of its
        network until it is published; the published targets stay as they are."""
        ...

    async def save_submission(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, submitter_id: uuid.UUID, now: datetime
    ) -> None:
        """Keep that a member submitted a post of a workspace at `now`; its status changes apart."""
        ...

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
        ...

    async def list_review_events(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> list[PostEvent]:
        """Return the submissions of a post of a workspace and the decisions of its reviews,
        oldest first."""
        ...

    async def find_last_review(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID
    ) -> StoredReview | None:
        """Return the latest decision on a post of a workspace; none when no admin decided."""
        ...

    async def delete_review(self, *, workspace_id: uuid.UUID, review_id: uuid.UUID) -> None:
        """Forget a decision of a workspace, which leaves the history of its post."""
        ...


class MentionDirectory(Protocol):
    """Accounts of the networks that the text of a post may mention."""

    async def search(self, *, query: str, limit: int) -> list[MentionableAccount]:
        """Return the first `limit` accounts whose name or handle holds the query, whatever
        their case and accents; the first ones for a blank query."""
        ...


@dataclass(frozen=True)
class PostServices:
    """Everything that the use cases of the posts depend on."""

    posts: PostRepository
    members: MemberDirectory
    jobs: JobQueue
    """Queue of the jobs that publish a scheduled post."""
    clock: Clock
    unit_of_work: UnitOfWork
