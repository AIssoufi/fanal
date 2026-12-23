"""What the deletion of an account needs from the outside."""

import uuid
from dataclasses import dataclass
from typing import Protocol

from fanal.application.auth.ports import AuthServices
from fanal.application.emails.ports import WaitingEmails
from fanal.domain.workspaces import Role


@dataclass(frozen=True)
class Place:
    """Place of a user in the team of a workspace, and who else is in it. An invitation without
    an answer is not a member."""

    workspace_id: uuid.UUID
    workspace_name: str
    role: Role
    other_members: int
    """Members of the workspace besides the user, whatever their role."""
    other_admins: int
    """Admins of the workspace besides the user."""

    @property
    def is_alone(self) -> bool:
        """Whether nobody else is in the workspace, which then leaves with the account."""
        return self.other_members == 0

    @property
    def is_only_admin(self) -> bool:
        """Whether the user must hand the role over first: others are in the workspace, and none
        of them could manage it."""
        return not self.is_alone and self.role == Role.ADMIN and self.other_admins == 0


class DepartureRepository(Protocol):
    """What leaves with an account, read and removed in the transaction of its deletion."""

    async def list_places(self, user_id: uuid.UUID) -> list[Place]:
        """Return the places of a user, in the order of the ids of their workspaces."""
        ...

    async def hold_places(self, user_id: uuid.UUID) -> list[Place]:
        """Return the places of a user, locking the admins of their workspaces until the end of
        the transaction, so that two admins never leave the others without one."""
        ...

    async def hold_workspace(self, workspace_id: uuid.UUID) -> int:
        """Lock a workspace and what is under way in it until the end of the transaction, and
        return how many members it has: nobody joins it any more, no job of it starts, and those
        that a dispatcher runs are waited for."""
        ...

    async def list_file_keys(self, workspace_id: uuid.UUID) -> list[str]:
        """Return the keys of the files of the media of a workspace."""
        ...

    async def delete_workspace(self, workspace_id: uuid.UUID) -> None:
        """Delete a workspace with everything in it."""
        ...

    async def delete_account(self, *, user_id: uuid.UUID, email: str) -> bool:
        """Delete an account, and the invitations to its address. What it wrote stays, without an
        author, and its daily posts keep its time zone.

        Returns:
            False when the account is gone already, deleted by another request.
        """
        ...


@dataclass(frozen=True)
class DeletionServices:
    """Everything that the deletion of an account depends on."""

    auth: AuthServices
    """Accounts, proofs, queue, clock and transaction, shared with the authentication."""
    departures: DepartureRepository
    waiting_emails: WaitingEmails
