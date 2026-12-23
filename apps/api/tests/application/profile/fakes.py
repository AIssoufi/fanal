"""In-memory doubles of what the deletion of an account depends on."""

import uuid
from dataclasses import dataclass, field

from fanal.application.profile.ports import DeletionServices, Place
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import (
    FakeServices,
    FakeUser,
    InMemoryAccounts,
    InMemoryWaitingEmails,
)


@dataclass
class InMemoryDepartures:
    """Places read from the workspaces of the users, and what a deletion removed."""

    accounts: InMemoryAccounts
    file_keys: dict[uuid.UUID, list[str]] = field(default_factory=dict)
    """Keys of the files of each workspace."""
    deleted_workspaces: list[uuid.UUID] = field(default_factory=list)
    joining: list[FakeUser] = field(default_factory=list)
    """People who accept an invitation to a workspace just before it is locked."""
    is_deleted_meanwhile: bool = False
    """Whether another request deletes the account just before this one does."""

    def members_of(self, workspace_id: uuid.UUID) -> dict[uuid.UUID, Role]:
        """Return the role of each member of a workspace, by user."""
        return {
            user.id: role
            for user in self.accounts.users.values()
            for id_, _, role in user.workspaces
            if id_ == workspace_id
        }

    async def list_places(self, user_id: uuid.UUID) -> list[Place]:
        user = self.accounts.by_id(user_id)
        places = []
        for workspace_id, name, role in [] if user is None else user.workspaces:
            others = self.members_of(workspace_id)
            del others[user_id]
            places.append(
                Place(
                    workspace_id=workspace_id,
                    workspace_name=name,
                    role=role,
                    other_members=len(others),
                    other_admins=list(others.values()).count(Role.ADMIN),
                )
            )
        return sorted(places, key=lambda place: place.workspace_id)

    async def hold_places(self, user_id: uuid.UUID) -> list[Place]:
        return await self.list_places(user_id)

    async def hold_workspace(self, workspace_id: uuid.UUID) -> int:
        return len(self.members_of(workspace_id)) + len(self.joining)

    async def list_file_keys(self, workspace_id: uuid.UUID) -> list[str]:
        return self.file_keys.get(workspace_id, [])

    async def delete_workspace(self, workspace_id: uuid.UUID) -> None:
        self.deleted_workspaces.append(workspace_id)

    async def delete_account(self, *, user_id: uuid.UUID, email: str) -> bool:
        if self.is_deleted_meanwhile:
            return False
        del self.accounts.users[email]
        return True


def deletion_services_of(
    *, fakes: FakeServices, departures: InMemoryDepartures
) -> DeletionServices:
    """Return the services of the deletion, on the doubles of the authentication."""
    return DeletionServices(
        auth=fakes.services,
        departures=departures,
        waiting_emails=InMemoryWaitingEmails(queue=fakes.jobs),
    )


def add_colleague(
    fakes: FakeServices, *, of: FakeUser, email: str, role: Role = Role.EDITOR
) -> FakeUser:
    """Add a member to the first workspace of a user."""
    colleague = fakes.accounts.add_user(email=email, workspace=None)
    workspace_id, name, _ = of.workspaces[0]
    colleague.workspaces.append((workspace_id, name, role))
    return colleague
