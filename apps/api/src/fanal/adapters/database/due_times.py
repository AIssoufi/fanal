"""Due times of the jobs that a session adds or queues again, kept until the session commits, so
that the API wakes the dispatcher at those times once the jobs are saved (ADR 0009).

`SqlJobs` notes each due time in the session. A commit makes them committed; a rollback drops
them, since their jobs no longer exist. The request then takes the committed ones and hands them
to the alarm of the dispatcher.

A savepoint changes nothing: its release waits for the commit of the whole transaction, and its
rollback keeps the due times noted, at worst one wake-up for nothing.
"""

from datetime import datetime

from sqlalchemy import event
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import Session, SessionTransaction

PENDING_KEY = "fanal_pending_due_times"
"""Key of `Session.info` that holds the due times not yet committed."""

COMMITTED_KEY = "fanal_committed_due_times"
"""Key of `Session.info` that holds the due times of committed jobs, until they are taken."""


def note_due_time(*, session: Session | AsyncSession, run_at: datetime) -> None:
    """Remember that a job of the session is due at `run_at`, until the session commits. An
    async session and the synchronous one it lends to `run_sync` share their notes."""
    session.info.setdefault(PENDING_KEY, []).append(run_at)


def take_committed_due_times(session: AsyncSession) -> list[datetime]:
    """Return the due times of the jobs that the session committed, and forget them, so that a
    second call returns none."""
    committed: list[datetime] = session.info.pop(COMMITTED_KEY, [])
    return committed


@event.listens_for(Session, "after_commit")
def keep_committed_due_times(session: Session) -> None:
    """Make the pending due times committed, once their jobs are saved: on the commit of the
    whole transaction, not on the release of a savepoint."""
    if session.in_nested_transaction():
        return
    pending = session.info.pop(PENDING_KEY, [])
    session.info.setdefault(COMMITTED_KEY, []).extend(pending)


@event.listens_for(Session, "after_soft_rollback")
def drop_rolled_back_due_times(session: Session, previous_transaction: SessionTransaction) -> None:
    """Forget the pending due times once the transaction that added their jobs rolls back."""
    is_outermost = previous_transaction.parent is None
    if is_outermost:
        session.info.pop(PENDING_KEY, None)
