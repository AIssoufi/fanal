"""Members of the workspaces, in Postgres."""

import uuid
from datetime import datetime

from sqlalchemy import Row, Select, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import Membership, User
from fanal.application.team.ports import StoredMember
from fanal.domain.workspaces import Role


def members_query(workspace_id: uuid.UUID) -> Select[uuid.UUID, str, str, Role, bool, datetime]:
    """Return the query of the members of a workspace, in the order they joined it."""
    return (
        select(
            User.id,
            User.name,
            User.email,
            Membership.role,
            Membership.requires_review,
            Membership.created_at,
        )
        .join(Membership, Membership.user_id == User.id)
        .where(Membership.workspace_id == workspace_id)
        .order_by(Membership.created_at, Membership.id)
    )


def member_of(row: Row[uuid.UUID, str, str, Role, bool, datetime]) -> StoredMember:
    """Return the member of a row of `members_query`."""
    return StoredMember(
        user_id=row.id,
        name=row.name,
        email=row.email,
        role=row.role,
        requires_review=row.requires_review,
        joined_at=row.created_at,
    )


class SqlTeamRepository:
    """Memberships of the workspaces, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_members(self, workspace_id: uuid.UUID) -> list[StoredMember]:
        """Return the members of a workspace, in the order they joined it."""
        rows = (await self._session.execute(members_query(workspace_id))).all()
        return [member_of(row) for row in rows]

    async def find_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID
    ) -> StoredMember | None:
        """Return a member of a workspace, or none when the user is not one."""
        query = members_query(workspace_id).where(Membership.user_id == user_id)
        row = (await self._session.execute(query)).one_or_none()
        return None if row is None else member_of(row)

    async def count_admins_for_update(self, workspace_id: uuid.UUID) -> int:
        """Return how many admins a workspace has, locking their memberships until the end of
        the transaction: a change waiting on them counts again once they are released. The order
        of the locks is the one of the deletion of an account, so that neither blocks the other."""
        query = (
            select(Membership.id)
            .where(Membership.workspace_id == workspace_id, Membership.role == Role.ADMIN)
            .order_by(Membership.id)
            .with_for_update()
        )
        return len((await self._session.execute(query)).all())

    async def update_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID, role: Role, requires_review: bool
    ) -> None:
        """Replace the role of a member and whether their posts go through a review."""
        await self._session.execute(
            update(Membership)
            .where(Membership.workspace_id == workspace_id, Membership.user_id == user_id)
            .values(role=role, requires_review=requires_review)
        )

    async def add_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID, role: Role, requires_review: bool
    ) -> None:
        """Make a user a member of a workspace."""
        self._session.add(
            Membership(
                workspace_id=workspace_id,
                user_id=user_id,
                role=role,
                requires_review=requires_review,
            )
        )
        await self._session.flush()
