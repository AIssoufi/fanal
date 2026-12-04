"""What the use cases of the team read, write and depend on."""

import uuid
from dataclasses import dataclass
from datetime import datetime
from typing import Protocol

from fanal.application.auth.ports import AuthServices
from fanal.domain.workspaces import Role


@dataclass(frozen=True)
class StoredMember:
    """Member of a workspace."""

    user_id: uuid.UUID
    name: str
    email: str
    role: Role
    requires_review: bool
    """Whether their posts go through a review before they go out."""
    joined_at: datetime


@dataclass(frozen=True)
class MemberChanges:
    """What an admin changes of a member: a value left as none keeps its own."""

    role: Role | None = None
    requires_review: bool | None = None


@dataclass(frozen=True)
class NewInvitation:
    """Invitation to save, with the hash of the token of its link."""

    workspace_id: uuid.UUID
    email: str
    role: Role
    requires_review: bool
    token_hash: str
    expires_at: datetime
    invited_by_id: uuid.UUID


@dataclass(frozen=True)
class StoredInvitation:
    """Invitation as the repository finds it, with the names that its page shows."""

    id: uuid.UUID
    workspace_id: uuid.UUID
    workspace_name: str
    email: str
    role: Role
    requires_review: bool
    expires_at: datetime
    accepted_at: datetime | None
    invited_by: str | None
    """Name of the admin who sent it; none once their account is gone."""


class TeamRepository(Protocol):
    """Members of the workspaces."""

    async def list_members(self, workspace_id: uuid.UUID) -> list[StoredMember]:
        """Return the members of a workspace, in the order they joined it."""
        ...

    async def find_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID
    ) -> StoredMember | None:
        """Return a member of a workspace, or none when the user is not one."""
        ...

    async def count_admins_for_update(self, workspace_id: uuid.UUID) -> int:
        """Return how many admins a workspace has, locking them until the end of the transaction,
        so that two admins never demote each other at once."""
        ...

    async def update_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID, role: Role, requires_review: bool
    ) -> None:
        """Replace the role of a member and whether their posts go through a review."""
        ...

    async def add_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID, role: Role, requires_review: bool
    ) -> None:
        """Make a user a member of a workspace."""
        ...


class InvitationRepository(Protocol):
    """Invitations to join the workspaces."""

    async def replace(self, invitation: NewInvitation) -> None:
        """Save an invitation in place of the pending ones of the same address to the same
        workspace."""
        ...

    async def find(self, token_hash: str) -> StoredInvitation | None:
        """Return the invitation of a token hash, or none."""
        ...

    async def find_for_update(self, token_hash: str) -> StoredInvitation | None:
        """Return the invitation of a token hash, locked until the end of the transaction, or
        none."""
        ...

    async def mark_accepted(self, *, invitation_id: uuid.UUID, now: datetime) -> None:
        """Record that an invitation was accepted at `now`: its link then serves no more."""
        ...


@dataclass(frozen=True)
class TeamServices:
    """Everything that the use cases of the team depend on."""

    auth: AuthServices
    """Accounts, sessions, queue, clock and transaction, shared with the authentication."""
    team: TeamRepository
    invitations: InvitationRepository
