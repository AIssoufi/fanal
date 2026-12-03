"""Tables of the background work: the queue of jobs and the daily statistics."""

import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import (
    CheckConstraint,
    Date,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    SmallInteger,
    String,
    Text,
    func,
    text,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from fanal.adapters.database.base import (
    FIRST_COLUMNS,
    Base,
    CreatedAtMixin,
    IdMixin,
    WorkspaceMixin,
    text_enum,
)
from fanal.domain.jobs import JobStatus


class Job(IdMixin, CreatedAtMixin, Base):
    """Job of the queue: publishing a target, sending an e-mail, computing statistics (T13)."""

    __tablename__ = "jobs"
    __table_args__ = (
        # The dispatcher takes the queued jobs whose time has come, the oldest first.
        Index("ix_jobs_status_run_at", "status", "run_at"),
        CheckConstraint("attempts >= 0", name="attempts_not_negative"),
    )

    workspace_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("workspaces.id", ondelete="CASCADE"), index=True
    )
    """Workspace of the job; none for a job outside any, such as a password reset e-mail."""
    kind: Mapped[str] = mapped_column(String(64))
    payload: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default=text("'{}'::jsonb"))
    run_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    status: Mapped[JobStatus] = mapped_column(
        text_enum(JobStatus, "job_status"), server_default=JobStatus.QUEUED.value
    )
    attempts: Mapped[int] = mapped_column(SmallInteger, server_default="0")
    locked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    last_error: Mapped[str | None] = mapped_column(Text)


class StatsDaily(WorkspaceMixin, Base):
    """Figures of one target on one day, filled by a daily job (T19)."""

    __tablename__ = "stats_daily"
    __table_args__ = (
        CheckConstraint("impressions >= 0", name="impressions_not_negative"),
        CheckConstraint("interactions >= 0", name="interactions_not_negative"),
    )

    post_target_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("post_targets.id", ondelete="CASCADE"),
        primary_key=True,
        sort_order=FIRST_COLUMNS,
    )
    day: Mapped[date] = mapped_column(Date, primary_key=True, sort_order=FIRST_COLUMNS)
    impressions: Mapped[int] = mapped_column(Integer, server_default="0")
    interactions: Mapped[int] = mapped_column(Integer, server_default="0")
