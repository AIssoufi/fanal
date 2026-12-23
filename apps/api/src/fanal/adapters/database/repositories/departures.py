"""What leaves with an account that its user deletes, in Postgres."""

import uuid

from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import aliased

from fanal.adapters.database.models import (
    Invitation,
    Job,
    Media,
    Membership,
    Post,
    User,
    Workspace,
)
from fanal.application.profile.ports import Place
from fanal.domain.workspaces import Role


class SqlDepartureRepository:
    """Places, workspaces and accounts, read and deleted in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_places(self, user_id: uuid.UUID) -> list[Place]:
        """Return the places of a user, in the order of the ids of their workspaces."""
        other = aliased(Membership)
        rows = await self._session.execute(
            select(
                Workspace.id,
                Workspace.name,
                Membership.role,
                func.count(other.id).label("other_members"),
                func.count(other.id).filter(other.role == Role.ADMIN).label("other_admins"),
            )
            .join(Membership, Membership.workspace_id == Workspace.id)
            .outerjoin(
                other,
                (other.workspace_id == Workspace.id) & (other.user_id != Membership.user_id),
            )
            .where(Membership.user_id == user_id)
            .group_by(Workspace.id, Workspace.name, Membership.role)
            .order_by(Workspace.id)
        )
        return [
            Place(
                workspace_id=row.id,
                workspace_name=row.name,
                role=row.role,
                other_members=row.other_members,
                other_admins=row.other_admins,
            )
            for row in rows
        ]

    async def hold_places(self, user_id: uuid.UUID) -> list[Place]:
        """Return the places of a user, once the admins of their workspaces are locked: another
        admin who was leaving is gone when the places are read."""
        workspaces = select(Membership.workspace_id).where(Membership.user_id == user_id)
        await self._session.execute(
            select(Membership.id)
            .where(Membership.workspace_id.in_(workspaces), Membership.role == Role.ADMIN)
            .order_by(Membership.id)
            .with_for_update()
        )
        return await self.list_places(user_id)

    async def hold_workspace(self, workspace_id: uuid.UUID) -> int:
        """Lock a workspace and what is under way in it, and return how many members it has.

        The jobs and the posts come first, as the dispatcher locks them, then the invitations: one
        accepted at that moment is waited for, or finds that it no longer exists. The members are
        counted once the workspace is locked, which nobody can join any more.
        """
        for model in (Job, Post, Invitation):
            await self._session.execute(
                select(model.id)
                .where(model.workspace_id == workspace_id)
                .order_by(model.id)
                .with_for_update()
            )
        await self._session.execute(
            select(Workspace.id).where(Workspace.id == workspace_id).with_for_update()
        )
        members = await self._session.scalar(
            select(func.count())
            .select_from(Membership)
            .where(Membership.workspace_id == workspace_id)
        )
        return members or 0

    async def list_file_keys(self, workspace_id: uuid.UUID) -> list[str]:
        """Return the keys of the files of the media of a workspace."""
        return list(
            await self._session.scalars(
                select(Media.r2_key).where(Media.workspace_id == workspace_id).order_by(Media.id)
            )
        )

    async def delete_workspace(self, workspace_id: uuid.UUID) -> None:
        """Delete a workspace; its rows of every table leave with it."""
        await self._session.execute(delete(Workspace).where(Workspace.id == workspace_id))

    async def delete_account(self, *, user_id: uuid.UUID, email: str) -> bool:
        """Delete an account and the invitations to its address, or return False when it is gone.

        A dispatcher that publishes a daily post adds the next one in the same transaction, for the
        same author: it is waited for, then the account is locked, and only then the time zone is
        written on every daily post, the new one included.
        """
        await self._session.execute(delete(Invitation).where(Invitation.email == email))
        daily_posts = (Post.author_id == user_id, Post.repeat_rule.is_not(None))
        await self._session.execute(
            select(Post.id).where(*daily_posts).order_by(Post.id).with_for_update()
        )
        time_zone = await self._session.scalar(
            select(User.timezone).where(User.id == user_id).with_for_update()
        )
        if time_zone is None:
            return False
        await self._session.execute(update(Post).where(*daily_posts).values(time_zone=time_zone))
        await self._session.execute(delete(User).where(User.id == user_id))
        return True
