"""Proofs with Google of the deletion of an account, in Postgres."""

import uuid
from datetime import datetime

from sqlalchemy import delete, insert
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import AccountDeletionProof


class SqlDeletionProofRepository:
    """Proofs stored hashed, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def replace(self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime) -> None:
        """Store a new proof of a user, in place of their previous ones."""
        await self._session.execute(
            delete(AccountDeletionProof).where(AccountDeletionProof.user_id == user_id)
        )
        await self._session.execute(
            insert(AccountDeletionProof).values(
                user_id=user_id, token_hash=token_hash, expires_at=expires_at
            )
        )

    async def take(self, *, user_id: uuid.UUID, token_hash: str) -> datetime | None:
        """Delete the proof of a token hash and return when it expires, or none when this user
        has no such proof.

        Two requests with the same proof cannot both take it: the second one waits for the first,
        then finds no row.
        """
        return await self._session.scalar(
            delete(AccountDeletionProof)
            .where(
                AccountDeletionProof.user_id == user_id,
                AccountDeletionProof.token_hash == token_hash,
            )
            .returning(AccountDeletionProof.expires_at)
        )
