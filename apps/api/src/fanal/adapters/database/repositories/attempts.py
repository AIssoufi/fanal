"""Attempts to sign in and to sign up, counted in Postgres so that every instance of the API
sees the same counts."""

from datetime import datetime

from sqlalchemy import delete, func, insert, select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import AuthAttempt
from fanal.application.auth.ports import AttemptSummary
from fanal.domain.attempts import AttemptKind


class SqlAttemptLog:
    """Attempts per kind and hashed key, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def summarize(
        self, *, kind: AttemptKind, key_hash: str, since: datetime
    ) -> AttemptSummary:
        """Return the attempts of a key made after `since`."""
        count, oldest = (
            await self._session.execute(
                select(func.count(), func.min(AuthAttempt.attempted_at)).where(
                    AuthAttempt.kind == kind,
                    AuthAttempt.key_hash == key_hash,
                    AuthAttempt.attempted_at > since,
                )
            )
        ).one()
        return AttemptSummary(count=count, oldest=oldest)

    async def record(self, *, kind: AttemptKind, key_hash: str, now: datetime) -> None:
        """Count one attempt of a key."""
        await self._session.execute(
            insert(AuthAttempt).values(kind=kind, key_hash=key_hash, attempted_at=now)
        )

    async def clear(self, *, kind: AttemptKind, key_hash: str) -> None:
        """Forget the attempts of a key."""
        await self._session.execute(
            delete(AuthAttempt).where(AuthAttempt.kind == kind, AuthAttempt.key_hash == key_hash)
        )

    async def forget_before(self, before: datetime) -> None:
        """Delete the attempts older than `before`."""
        await self._session.execute(delete(AuthAttempt).where(AuthAttempt.attempted_at < before))
