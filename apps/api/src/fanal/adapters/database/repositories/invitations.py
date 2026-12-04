"""Invitations to join the workspaces, in Postgres."""

import uuid
from datetime import datetime

from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from fanal.adapters.database.models import Invitation, User, Workspace
from fanal.application.team.ports import NewInvitation, StoredInvitation


class SqlInvitationRepository:
    """Invitations, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def replace(self, invitation: NewInvitation) -> None:
        """Save an invitation in place of the pending ones of the same address to the same
        workspace; those accepted stay, as a trace."""
        await self._session.execute(
            delete(Invitation).where(
                Invitation.workspace_id == invitation.workspace_id,
                Invitation.email == invitation.email,
                Invitation.accepted_at.is_(None),
            )
        )
        self._session.add(
            Invitation(
                workspace_id=invitation.workspace_id,
                email=invitation.email,
                role=invitation.role,
                requires_review=invitation.requires_review,
                token_hash=invitation.token_hash,
                expires_at=invitation.expires_at,
                invited_by_id=invitation.invited_by_id,
            )
        )
        await self._session.flush()

    async def find(self, token_hash: str) -> StoredInvitation | None:
        """Return the invitation of a token hash, or none."""
        return await self._find(token_hash, for_update=False)

    async def find_for_update(self, token_hash: str) -> StoredInvitation | None:
        """Return the invitation of a token hash, locked until the end of the transaction, or
        none."""
        return await self._find(token_hash, for_update=True)

    async def _find(self, token_hash: str, *, for_update: bool) -> StoredInvitation | None:
        """Return the invitation of a token hash, with the name of its workspace and of the
        admin who sent it, or none."""
        inviter = aliased(User)
        query = (
            select(
                Invitation.id,
                Invitation.workspace_id,
                Workspace.name.label("workspace_name"),
                Invitation.email,
                Invitation.role,
                Invitation.requires_review,
                Invitation.expires_at,
                Invitation.accepted_at,
                inviter.name.label("invited_by"),
            )
            .join(Workspace, Workspace.id == Invitation.workspace_id)
            .outerjoin(inviter, inviter.id == Invitation.invited_by_id)
            .where(Invitation.token_hash == token_hash)
        )
        if for_update:
            query = query.with_for_update(of=Invitation)
        row = (await self._session.execute(query)).one_or_none()
        if row is None:
            return None
        return StoredInvitation(
            id=row.id,
            workspace_id=row.workspace_id,
            workspace_name=row.workspace_name,
            email=row.email,
            role=row.role,
            requires_review=row.requires_review,
            expires_at=row.expires_at,
            accepted_at=row.accepted_at,
            invited_by=row.invited_by,
        )

    async def mark_accepted(self, *, invitation_id: uuid.UUID, now: datetime) -> None:
        """Record that an invitation was accepted at `now`: its link then serves no more."""
        await self._session.execute(
            update(Invitation).where(Invitation.id == invitation_id).values(accepted_at=now)
        )
