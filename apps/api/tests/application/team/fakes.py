"""In-memory doubles of the team, to test its use cases alone and its routes."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from fanal.application.auth.ports import AccessClaims
from fanal.application.auth.tokens import hash_token
from fanal.application.team.ports import (
    NewInvitation,
    StoredInvitation,
    StoredMember,
    TeamServices,
)
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import (
    SIGNED_UP_AT,
    START,
    FakeServices,
    FakeUser,
    InMemoryAccounts,
)

INVITATION_TOKEN = "jeton-de-lea"  # noqa: S105 (token of the invitation of the tests)
"""Token of the link of the invitation that the tests add."""

LEA_EMAIL = "lea@maisonlumen.fr"
"""Address of Léa, whom the InviteMember mockup invites."""


@dataclass
class InMemoryTeam:
    """Memberships of the doubles of the accounts, with whether each requires a review."""

    accounts: InMemoryAccounts
    reviews: set[tuple[uuid.UUID, uuid.UUID]] = field(default_factory=set)
    """Workspace and user of each membership whose posts go through a review."""
    admin_locks: int = 0
    """How many times the admins of a workspace were counted and locked."""

    def members_of(self, workspace_id: uuid.UUID) -> list[tuple[FakeUser, Role]]:
        """Return the users of a workspace with their role, in the order they were added."""
        return [
            (user, role)
            for user in self.accounts.users.values()
            for owner, _name, role in user.workspaces
            if owner == workspace_id
        ]

    def stored(self, *, workspace_id: uuid.UUID, user: FakeUser, role: Role) -> StoredMember:
        """Return a member as the repository finds them."""
        return StoredMember(
            user_id=user.id,
            name=user.name,
            email=user.email,
            role=role,
            requires_review=(workspace_id, user.id) in self.reviews,
            joined_at=SIGNED_UP_AT,
        )

    async def list_members(self, workspace_id: uuid.UUID) -> list[StoredMember]:
        return [
            self.stored(workspace_id=workspace_id, user=user, role=role)
            for user, role in self.members_of(workspace_id)
        ]

    async def find_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID
    ) -> StoredMember | None:
        members = await self.list_members(workspace_id)
        return next((member for member in members if member.user_id == user_id), None)

    async def count_admins_for_update(self, workspace_id: uuid.UUID) -> int:
        self.admin_locks += 1
        return sum(1 for _user, role in self.members_of(workspace_id) if role == Role.ADMIN)

    async def update_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID, role: Role, requires_review: bool
    ) -> None:
        user = self.accounts.by_id(user_id)
        assert user is not None
        user.workspaces = [
            (owner, name, role if owner == workspace_id else old_role)
            for owner, name, old_role in user.workspaces
        ]
        self.set_review(workspace_id=workspace_id, user_id=user_id, requires_review=requires_review)

    async def add_member(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID, role: Role, requires_review: bool
    ) -> None:
        user = self.accounts.by_id(user_id)
        assert user is not None
        user.workspaces.append((workspace_id, self.workspace_name(workspace_id), role))
        self.set_review(workspace_id=workspace_id, user_id=user_id, requires_review=requires_review)

    def set_review(
        self, *, workspace_id: uuid.UUID, user_id: uuid.UUID, requires_review: bool
    ) -> None:
        """Record whether the posts of a member go through a review, which their session tells
        when the workspace is their first."""
        key = (workspace_id, user_id)
        if requires_review:
            self.reviews.add(key)
        else:
            self.reviews.discard(key)
        user = self.accounts.by_id(user_id)
        if user is not None and user.workspaces and user.workspaces[0][0] == workspace_id:
            user.requires_review = requires_review

    def workspace_name(self, workspace_id: uuid.UUID) -> str:
        """Return the name of a workspace, from one of its members."""
        names = (
            name
            for user in self.accounts.users.values()
            for owner, name, _role in user.workspaces
            if owner == workspace_id
        )
        return next(names, "Maison Lumen")


@dataclass
class FakeInvitation:
    """Invitation of `InMemoryInvitations`."""

    id: uuid.UUID
    workspace_id: uuid.UUID
    email: str
    role: Role
    requires_review: bool
    token_hash: str
    expires_at: datetime
    invited_by_id: uuid.UUID | None
    accepted_at: datetime | None = None


@dataclass
class InMemoryInvitations:
    """Invitations in a list, in the order they were saved."""

    team: InMemoryTeam
    invitations: list[FakeInvitation] = field(default_factory=list)
    locked: list[str] = field(default_factory=list)
    """Token hashes of the invitations found for an update, in order."""

    def add(
        self,
        *,
        workspace_id: uuid.UUID,
        email: str = LEA_EMAIL,
        token: str = INVITATION_TOKEN,
        role: Role = Role.EDITOR,
        requires_review: bool = True,
        expires_at: datetime = START + timedelta(days=7),
        invited_by_id: uuid.UUID | None = None,
        accepted_at: datetime | None = None,
    ) -> FakeInvitation:
        """Add an invitation, as a past request would."""
        invitation = FakeInvitation(
            id=uuid.uuid4(),
            workspace_id=workspace_id,
            email=email,
            role=role,
            requires_review=requires_review,
            token_hash=hash_token(token),
            expires_at=expires_at,
            invited_by_id=invited_by_id,
            accepted_at=accepted_at,
        )
        self.invitations.append(invitation)
        return invitation

    def stored(self, invitation: FakeInvitation) -> StoredInvitation:
        """Return an invitation as the repository finds it."""
        inviter = (
            None
            if invitation.invited_by_id is None
            else self.team.accounts.by_id(invitation.invited_by_id)
        )
        return StoredInvitation(
            id=invitation.id,
            workspace_id=invitation.workspace_id,
            workspace_name=self.team.workspace_name(invitation.workspace_id),
            email=invitation.email,
            role=invitation.role,
            requires_review=invitation.requires_review,
            expires_at=invitation.expires_at,
            accepted_at=invitation.accepted_at,
            invited_by=None if inviter is None else inviter.name,
        )

    async def replace(self, invitation: NewInvitation) -> None:
        self.invitations = [
            kept
            for kept in self.invitations
            if not (
                kept.workspace_id == invitation.workspace_id
                and kept.email == invitation.email
                and kept.accepted_at is None
            )
        ]
        self.invitations.append(
            FakeInvitation(
                id=uuid.uuid4(),
                workspace_id=invitation.workspace_id,
                email=invitation.email,
                role=invitation.role,
                requires_review=invitation.requires_review,
                token_hash=invitation.token_hash,
                expires_at=invitation.expires_at,
                invited_by_id=invitation.invited_by_id,
            )
        )

    async def find(self, token_hash: str) -> StoredInvitation | None:
        found = next((item for item in self.invitations if item.token_hash == token_hash), None)
        return None if found is None else self.stored(found)

    async def find_for_update(self, token_hash: str) -> StoredInvitation | None:
        self.locked.append(token_hash)
        return await self.find(token_hash)

    async def mark_accepted(self, *, invitation_id: uuid.UUID, now: datetime) -> None:
        for invitation in self.invitations:
            if invitation.id == invitation_id:
                invitation.accepted_at = now


@dataclass
class FakeTeamServices:
    """Doubles of a test of the team, on the accounts of the doubles of the authentication."""

    auth: FakeServices = field(default_factory=FakeServices)
    team: InMemoryTeam = field(init=False)
    invitations: InMemoryInvitations = field(init=False)

    def __post_init__(self) -> None:
        self.team = InMemoryTeam(accounts=self.auth.accounts)
        self.invitations = InMemoryInvitations(team=self.team)

    @property
    def services(self) -> TeamServices:
        """Services of the use cases of the team, on these doubles."""
        return TeamServices(auth=self.auth.services, team=self.team, invitations=self.invitations)

    def add_member(
        self,
        *,
        email: str,
        workspace_id: uuid.UUID,
        role: Role,
        name: str = "Hugo Martin",
        requires_review: bool = False,
    ) -> FakeUser:
        """Add a user who joins an existing workspace with a role."""
        user = self.auth.accounts.add_user(email=email, workspace=None)
        user.name = name
        user.workspaces.append((workspace_id, self.team.workspace_name(workspace_id), role))
        self.team.set_review(
            workspace_id=workspace_id, user_id=user.id, requires_review=requires_review
        )
        return user


def workspace_of(user: FakeUser) -> uuid.UUID:
    """Return the id of the first workspace of a user of the doubles."""
    return user.workspaces[0][0]


def caller_of(user: FakeUser) -> AccessClaims:
    """Return what an access token of a user tells."""
    return AccessClaims(user_id=user.id, session_id=uuid.uuid4())
