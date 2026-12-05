"""Connections of social accounts on their way to the network and back, in Postgres."""

from datetime import datetime

from sqlalchemy import delete, insert
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import AccountConnection
from fanal.application.accounts.ports import PendingConnection


class SqlConnectionRepository:
    """Connections stored under the hash of their state, in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def add(self, *, connection: PendingConnection, state_hash: str) -> None:
        """Keep a connection under the hash of its state."""
        await self._session.execute(
            insert(AccountConnection).values(
                workspace_id=connection.workspace_id,
                user_id=connection.user_id,
                network=connection.network,
                account_id=connection.account_id,
                state_hash=state_hash,
                code_verifier_encrypted=connection.code_verifier_encrypted,
                redirect_uri=connection.redirect_uri,
                expires_at=connection.expires_at,
            )
        )

    async def take(self, state_hash: str) -> PendingConnection | None:
        """Delete the connection of a state hash and return it, or none.

        The deletion returns the row, so that two requests with one state cannot both find it:
        the second waits for the first, then deletes nothing.
        """
        row = (
            await self._session.execute(
                delete(AccountConnection)
                .where(AccountConnection.state_hash == state_hash)
                .returning(
                    AccountConnection.workspace_id,
                    AccountConnection.user_id,
                    AccountConnection.network,
                    AccountConnection.account_id,
                    AccountConnection.code_verifier_encrypted,
                    AccountConnection.redirect_uri,
                    AccountConnection.expires_at,
                )
            )
        ).one_or_none()
        if row is None:
            return None
        return PendingConnection(
            workspace_id=row.workspace_id,
            user_id=row.user_id,
            network=row.network,
            account_id=row.account_id,
            code_verifier_encrypted=row.code_verifier_encrypted,
            redirect_uri=row.redirect_uri,
            expires_at=row.expires_at,
        )

    async def delete_expired(self, now: datetime) -> None:
        """Delete the connections that ended before now."""
        await self._session.execute(
            delete(AccountConnection).where(AccountConnection.expires_at <= now)
        )
