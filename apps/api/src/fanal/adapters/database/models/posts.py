"""Tables of the posts: the posts, the next messages of a thread, their targets, their media and
the decisions of their reviews."""

import uuid
from datetime import datetime

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    SmallInteger,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column

from fanal.adapters.database.base import (
    FIRST_COLUMNS,
    WORKSPACE_COLUMN,
    Base,
    CreatedAtMixin,
    IdMixin,
    TimestampsMixin,
    WorkspaceMixin,
    text_enum,
    workspace_foreign_key,
)
from fanal.domain.media import MEDIA_NAME_MAX_LENGTH
from fanal.domain.posts import (
    TITLE_MAX_LENGTH,
    PostStatus,
    RepeatRule,
    ReviewDecision,
    TargetStatus,
)
from fanal.domain.users import TIME_ZONE_MAX_LENGTH

POSITIVE_POSITION_CHECK = "position >= 1"
"""Positions count from 1, in the order shown."""


class Post(IdMixin, TimestampsMixin, Base):
    """Post written once for several social accounts."""

    __tablename__ = "posts"
    __table_args__ = (
        # The calendar and the lists read the posts of a workspace by date.
        Index("ix_posts_workspace_id_scheduled_at", "workspace_id", "scheduled_at"),
    )

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        workspace_foreign_key(), sort_order=WORKSPACE_COLUMN
    )
    """Indexed by the index on the workspace and the date, which starts with it."""
    author_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    """Author, kept empty once they delete their account: the post stays in the workspace."""
    title: Mapped[str | None] = mapped_column(String(TITLE_MAX_LENGTH))
    """Name of the post in the lists and the calendar, never published; none until the author
    gives one."""
    body: Mapped[str] = mapped_column(Text, server_default="")
    status: Mapped[PostStatus] = mapped_column(
        text_enum(PostStatus, "post_status"), server_default=PostStatus.DRAFT.value
    )
    scheduled_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    repeat_rule: Mapped[RepeatRule | None] = mapped_column(text_enum(RepeatRule, "repeat_rule"))
    time_zone: Mapped[str | None] = mapped_column(String(TIME_ZONE_MAX_LENGTH))
    """Time zone that a post which repeats keeps its time of the day in once its author deleted
    their account. While they have one, their own time zone decides."""


class ThreadItem(IdMixin, WorkspaceMixin, Base):
    """Next message of a thread, after the body of the post."""

    __tablename__ = "thread_items"
    __table_args__ = (
        # Deferred to the end of the transaction, so that the messages can swap their positions.
        UniqueConstraint("post_id", "position", deferrable=True, initially="DEFERRED"),
        CheckConstraint(POSITIVE_POSITION_CHECK, name="position_positive"),
    )

    post_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("posts.id", ondelete="CASCADE"))
    """Indexed by the unique constraint, which starts with it."""
    position: Mapped[int] = mapped_column(SmallInteger)
    body: Mapped[str] = mapped_column(Text)


class PostTarget(IdMixin, TimestampsMixin, WorkspaceMixin, Base):
    """A post on one social account, and how its publishing went there.

    Its id is the idempotency key of the publishing: a published target is never sent again.
    """

    __tablename__ = "post_targets"
    __table_args__ = (UniqueConstraint("post_id", "social_account_id"),)

    post_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("posts.id", ondelete="CASCADE"))
    """Indexed by the unique constraint, which starts with it."""
    social_account_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("social_accounts.id", ondelete="CASCADE"), index=True
    )
    status: Mapped[TargetStatus] = mapped_column(
        text_enum(TargetStatus, "target_status"), server_default=TargetStatus.PENDING.value
    )
    external_id: Mapped[str | None] = mapped_column(String(255))
    """Id of the post on the network, once published."""
    published_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error: Mapped[str | None] = mapped_column(Text)
    """Last answer of the network to a try that failed, kept until the target is published."""
    attempts: Mapped[int] = mapped_column(SmallInteger, server_default="0")
    """Tries of its publishing since the post last went out, or was sent again."""
    first_attempt_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_attempt_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class Media(IdMixin, CreatedAtMixin, WorkspaceMixin, Base):
    """Image or video uploaded to the storage of the workspace."""

    __tablename__ = "media"
    __table_args__ = (CheckConstraint("size >= 0", name="size_not_negative"),)

    name: Mapped[str] = mapped_column(String(MEDIA_NAME_MAX_LENGTH))
    """Name that the library shows, from the name of the uploaded file."""
    r2_key: Mapped[str] = mapped_column(String(512), unique=True)
    """Key of the file in the R2 bucket, or on the local disk in development."""
    mime_type: Mapped[str] = mapped_column(String(127))
    size: Mapped[int] = mapped_column(BigInteger)
    """Size of the file, in bytes."""
    alt_text: Mapped[str | None] = mapped_column(Text)


class PostMedia(WorkspaceMixin, Base):
    """Media of a post, in their order."""

    __tablename__ = "post_media"
    __table_args__ = (
        UniqueConstraint("post_id", "position", deferrable=True, initially="DEFERRED"),
        CheckConstraint(POSITIVE_POSITION_CHECK, name="position_positive"),
    )

    post_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("posts.id", ondelete="CASCADE"), primary_key=True, sort_order=FIRST_COLUMNS
    )
    media_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("media.id", ondelete="CASCADE"),
        primary_key=True,
        index=True,
        sort_order=FIRST_COLUMNS,
    )
    position: Mapped[int] = mapped_column(SmallInteger)


class Review(IdMixin, CreatedAtMixin, WorkspaceMixin, Base):
    """Decision of an admin on a submitted post."""

    __tablename__ = "reviews"

    post_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("posts.id", ondelete="CASCADE"), index=True
    )
    reviewer_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    decision: Mapped[ReviewDecision] = mapped_column(text_enum(ReviewDecision, "decision"))
    comment: Mapped[str | None] = mapped_column(Text)


class Submission(IdMixin, CreatedAtMixin, WorkspaceMixin, Base):
    """Post that an editor whose posts go through a review sent to the admins (T16)."""

    __tablename__ = "submissions"

    post_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("posts.id", ondelete="CASCADE"), index=True
    )
    submitter_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
