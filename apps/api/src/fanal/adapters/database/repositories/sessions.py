"""Refresh tokens of the open sessions, in Postgres."""

import uuid
from datetime import datetime

from sqlalchemy import func, insert, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import RefreshToken
from fanal.application.auth.ports import StoredSession


class SqlSessionRepository:
    """Refresh tokens, stored hashed, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def add(
        self,
        *,
        user_id: uuid.UUID,
        token_hash: str,
        expires_at: datetime,
        persistent: bool,
        session_id: uuid.UUID,
        session_started_at: datetime,
    ) -> None:
        """Store a new refresh token of a session."""
        await self._session.execute(
            insert(RefreshToken).values(
                user_id=user_id,
                token_hash=token_hash,
                expires_at=expires_at,
                persistent=persistent,
                session_id=session_id,
                session_started_at=session_started_at,
            )
        )

    async def find_for_update(self, token_hash: str) -> StoredSession | None:
        """Return the session of a token hash, its row locked until the end of the transaction."""
        row = (
            await self._session.execute(
                select(
                    RefreshToken.id,
                    RefreshToken.user_id,
                    RefreshToken.expires_at,
                    RefreshToken.revoked_at,
                    RefreshToken.replaced_at,
                    RefreshToken.persistent,
                    RefreshToken.session_id,
                    RefreshToken.session_started_at,
                )
                .where(RefreshToken.token_hash == token_hash)
                .with_for_update()
            )
        ).one_or_none()
        if row is None:
            return None
        return StoredSession(
            id=row.id,
            user_id=row.user_id,
            expires_at=row.expires_at,
            revoked_at=row.revoked_at,
            replaced_at=row.replaced_at,
            persistent=row.persistent,
            session_id=row.session_id,
            session_started_at=row.session_started_at,
        )

    async def revoke(self, *, session_id: uuid.UUID, now: datetime) -> None:
        """Mark one refresh token as no longer valid, unless it already is."""
        await self._session.execute(
            update(RefreshToken)
            .where(RefreshToken.id == session_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )

    async def replace(self, *, session_id: uuid.UUID, now: datetime) -> None:
        """Mark one refresh token as replaced by a renewal, unless it is already revoked."""
        await self._session.execute(
            update(RefreshToken)
            .where(RefreshToken.id == session_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now, replaced_at=now)
        )

    async def revoke_all(
        self, *, user_id: uuid.UUID, now: datetime, except_session_id: uuid.UUID | None = None
    ) -> None:
        """Mark every valid refresh token of a user as no longer valid, except those of the
        session `except_session_id` when given."""
        statement = update(RefreshToken).where(
            RefreshToken.user_id == user_id, RefreshToken.revoked_at.is_(None)
        )
        if except_session_id is not None:
            statement = statement.where(RefreshToken.session_id != except_session_id)
        await self._session.execute(statement.values(revoked_at=now))

    async def revoke_session(self, *, session_id: uuid.UUID, now: datetime) -> None:
        """Mark every valid refresh token of one session as no longer valid, the session
        `session_id` that renewals keep."""
        await self._session.execute(
            update(RefreshToken)
            .where(RefreshToken.session_id == session_id, RefreshToken.revoked_at.is_(None))
            .values(revoked_at=now)
        )

    async def find_started_at(self, session_id: uuid.UUID) -> datetime | None:
        """Return when a session started, or none for an unknown one."""
        return await self._session.scalar(
            select(func.min(RefreshToken.session_started_at)).where(
                RefreshToken.session_id == session_id
            )
        )
