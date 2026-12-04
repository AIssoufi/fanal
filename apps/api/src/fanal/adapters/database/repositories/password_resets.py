"""Password reset links, in Postgres."""

import uuid
from datetime import datetime

from sqlalchemy import Select, delete, insert, select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import PasswordReset, User
from fanal.application.auth.ports import StoredPasswordReset


class SqlPasswordResetRepository:
    """Links stored hashed, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def replace(self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime) -> None:
        """Store a new link of a user, in place of their previous ones."""
        await self.delete_for_user(user_id)
        await self._session.execute(
            insert(PasswordReset).values(
                user_id=user_id, token_hash=token_hash, expires_at=expires_at
            )
        )

    async def find(self, token_hash: str) -> StoredPasswordReset | None:
        """Return the link of a token hash, or none."""
        return await self._read(select_link(token_hash))

    async def find_for_update(self, token_hash: str) -> StoredPasswordReset | None:
        """Return the link of a token hash, its row locked until the end of the transaction.

        A second use of the link waits for the first one, then finds it deleted.
        """
        return await self._read(select_link(token_hash).with_for_update(of=PasswordReset))

    async def delete_for_user(self, user_id: uuid.UUID) -> None:
        """Delete every link of a user."""
        await self._session.execute(delete(PasswordReset).where(PasswordReset.user_id == user_id))

    async def _read(
        self, statement: Select[uuid.UUID, str, datetime]
    ) -> StoredPasswordReset | None:
        """Return the link that a query of `select_link` finds, or none."""
        row = (await self._session.execute(statement)).one_or_none()
        if row is None:
            return None
        return StoredPasswordReset(user_id=row.user_id, email=row.email, expires_at=row.expires_at)


def select_link(token_hash: str) -> Select[uuid.UUID, str, datetime]:
    """Return the query of the link of a token hash, with the address of its user."""
    return (
        select(PasswordReset.user_id, User.email, PasswordReset.expires_at)
        .join(User, User.id == PasswordReset.user_id)
        .where(PasswordReset.token_hash == token_hash)
    )
