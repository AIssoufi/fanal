"""Users and their workspaces, in Postgres."""

import uuid
from collections.abc import Collection
from datetime import datetime

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.sql import ColumnElement

from fanal.adapters.database.models import Membership, User, Workspace
from fanal.application.auth.errors import EmailTakenError
from fanal.application.auth.ports import (
    ProfileChanges,
    SessionIdentity,
    StoredProfile,
    StoredUser,
)
from fanal.domain.workspaces import Role, review_required


class SqlAccountRepository:
    """Users, workspaces and memberships, read and written in the session of a request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def find_user_by_email(self, email: str) -> StoredUser | None:
        """Return the user of a normalized address, or none."""
        return await self._find_user(User.email == email)

    async def find_user_by_id(self, user_id: uuid.UUID) -> StoredUser | None:
        """Return the user of an id, or none."""
        return await self._find_user(User.id == user_id)

    async def _find_user(self, condition: ColumnElement[bool]) -> StoredUser | None:
        """Return the user that matches a condition, or none."""
        row = (
            await self._session.execute(
                select(User.id, User.email, User.name, User.password_hash).where(condition)
            )
        ).one_or_none()
        if row is None:
            return None
        return StoredUser(
            id=row.id, email=row.email, name=row.name, password_hash=row.password_hash
        )

    async def create_owner(
        self, *, name: str, email: str, password_hash: str | None, workspace_name: str
    ) -> SessionIdentity:
        """Create a user, their workspace and their admin membership. A user without a
        password hash signs in another way, such as with Google.

        Raises:
            EmailTakenError: When another user saved the address meanwhile; the transaction
                goes on without the new rows.
        """
        user = User(email=email, name=name, password_hash=password_hash)
        workspace = Workspace(name=workspace_name)
        try:
            async with self._session.begin_nested():
                self._session.add_all([user, workspace])
                await self._session.flush()
        except IntegrityError as error:
            raise EmailTakenError from error
        self._session.add(Membership(workspace_id=workspace.id, user_id=user.id, role=Role.ADMIN))
        await self._session.flush()
        return SessionIdentity(
            user_id=user.id,
            email=user.email,
            name=user.name,
            workspace_id=workspace.id,
            workspace_name=workspace.name,
            role=Role.ADMIN,
            has_password=password_hash is not None,
        )

    async def create_user(self, *, name: str, email: str, password_hash: str) -> uuid.UUID:
        """Create a user who belongs to no workspace yet, and return their id.

        Raises:
            EmailTakenError: When another user saved the address meanwhile; the transaction
                goes on without the new row.
        """
        user = User(email=email, name=name, password_hash=password_hash)
        try:
            async with self._session.begin_nested():
                self._session.add(user)
                await self._session.flush()
        except IntegrityError as error:
            raise EmailTakenError from error
        return user.id

    async def find_identity(self, user_id: uuid.UUID) -> SessionIdentity | None:
        """Return the user with the first workspace they joined, or none without any."""
        row = (
            await self._session.execute(
                select(
                    User.email,
                    User.name,
                    User.password_hash.is_not(None).label("has_password"),
                    Workspace.id.label("workspace_id"),
                    Workspace.name.label("workspace_name"),
                    Membership.role,
                    Membership.requires_review,
                )
                .join(Membership, Membership.user_id == User.id)
                .join(Workspace, Workspace.id == Membership.workspace_id)
                .where(User.id == user_id)
                .order_by(Membership.created_at, Membership.id)
                .limit(1)
            )
        ).one_or_none()
        if row is None:
            return None
        return SessionIdentity(
            user_id=user_id,
            email=row.email,
            name=row.name,
            workspace_id=row.workspace_id,
            workspace_name=row.workspace_name,
            role=row.role,
            has_password=row.has_password,
            requires_review=review_required(role=row.role, requires_review=row.requires_review),
        )

    async def update_password_hash(self, *, user_id: uuid.UUID, password_hash: str) -> None:
        """Replace the password hash of a user."""
        await self._session.execute(
            update(User).where(User.id == user_id).values(password_hash=password_hash)
        )

    async def change_password(
        self, *, user_id: uuid.UUID, password_hash: str, now: datetime
    ) -> None:
        """Replace the password of a user with a new one, chosen at `now`."""
        await self._session.execute(
            update(User)
            .where(User.id == user_id)
            .values(password_hash=password_hash, password_changed_at=now)
        )

    async def find_profile(self, user_id: uuid.UUID) -> StoredProfile | None:
        """Return the profile of a user, or none."""
        row = (
            await self._session.execute(
                select(
                    User.email,
                    User.name,
                    User.timezone,
                    User.password_changed_at,
                    User.password_hash.is_not(None).label("has_password"),
                ).where(User.id == user_id)
            )
        ).one_or_none()
        if row is None:
            return None
        return StoredProfile(
            user_id=user_id,
            email=row.email,
            name=row.name,
            time_zone=row.timezone,
            password_changed_at=row.password_changed_at,
            has_password=row.has_password,
        )

    async def update_profile(self, *, user_id: uuid.UUID, changes: ProfileChanges) -> None:
        """Replace the values of a profile that `changes` gives.

        Raises:
            EmailTakenError: When another user saved the address meanwhile; the transaction
                goes on without the change.
        """
        values = {
            column: value
            for column, value in (
                ("name", changes.name),
                ("email", changes.email),
                ("timezone", changes.time_zone),
            )
            if value is not None
        }
        if not values:
            return
        try:
            async with self._session.begin_nested():
                await self._session.execute(update(User).where(User.id == user_id).values(**values))
        except IntegrityError as error:
            raise EmailTakenError from error


class SqlEmailAccounts:
    """Accounts that the e-mails of the queue are sent to, or name, read by the dispatcher."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def hold_existing(self, user_ids: Collection[uuid.UUID]) -> set[uuid.UUID]:
        """Return which of these accounts still exist, and keep them from being deleted until the
        end of the transaction. An account being deleted at that moment is waited for.

        `FOR KEY SHARE` only conflicts with the deletion of the row, or a change of its key: a
        member can still change their profile while an e-mail leaves.
        """
        return set(
            await self._session.scalars(
                select(User.id)
                .where(User.id.in_(user_ids))
                .order_by(User.id)
                .with_for_update(read=True, key_share=True)
            )
        )
