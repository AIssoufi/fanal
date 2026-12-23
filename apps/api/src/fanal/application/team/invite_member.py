"""Inviting a person to join the workspace, by e-mail."""

from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.ports import AccessClaims
from fanal.application.auth.tokens import draw_token, hash_token
from fanal.application.emails.messages import SEND_EMAIL_JOB, invitation_payload
from fanal.application.team.errors import AlreadyMemberError, MemberElsewhereError
from fanal.application.team.members import find_team_admin
from fanal.application.team.ports import NewInvitation, TeamServices
from fanal.domain.demo import DemoLock
from fanal.domain.invitations import INVITATION_LIFETIME
from fanal.domain.users import normalize_email
from fanal.domain.workspaces import Role, review_required


@dataclass(frozen=True)
class InvitationCommand:
    """What the dialog "Inviter un membre" sends."""

    email: str
    role: Role
    requires_review: bool
    """Whether "Faire valider ses publications avant envoi" is ticked."""


@dataclass(frozen=True)
class SentInvitation:
    """Invitation sent, as "C’est envoyé" tells it."""

    email: str
    role: Role
    requires_review: bool
    expires_at: datetime


async def invite_member(
    *, caller: AccessClaims, command: InvitationCommand, services: TeamServices
) -> SentInvitation:
    """Invite an address to the caller's workspace with a role, and send it the link by e-mail.

    The new invitation replaces the one still pending for the address, and the e-mail leaves
    through the queue, in the same transaction. Only an editor's posts go through a review.
    An account works in one workspace only: the address of an account that has one is refused.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        DemoAccountLockedError: When the caller is the shared demo account, whatever its role.
        TeamRoleNotAllowedError: When the caller is not an admin.
        AlreadyMemberError: When the account of the address is a member of the workspace.
        MemberElsewhereError: When the account of the address belongs to another workspace.
    """
    admin = await find_team_admin(caller=caller, lock=DemoLock.INVITATION, services=services)
    auth = services.auth
    now = auth.clock.now()
    email = normalize_email(command.email)
    user = await auth.accounts.find_user_by_email(email)
    identity = None if user is None else await auth.accounts.find_identity(user.id)
    if identity is not None:
        if identity.workspace_id == admin.workspace_id:
            raise AlreadyMemberError
        raise MemberElsewhereError

    token = draw_token()
    requires_review = review_required(role=command.role, requires_review=command.requires_review)
    expires_at = now + INVITATION_LIFETIME
    await services.invitations.replace(
        NewInvitation(
            workspace_id=admin.workspace_id,
            email=email,
            role=command.role,
            requires_review=requires_review,
            token_hash=hash_token(token),
            expires_at=expires_at,
            invited_by_id=admin.user_id,
        )
    )
    await auth.jobs.enqueue(
        kind=SEND_EMAIL_JOB,
        payload=invitation_payload(
            to=email,
            inviter=admin.name,
            inviter_id=admin.user_id,
            workspace=admin.workspace_name,
            role=command.role,
            token=token,
            requires_review=requires_review,
        ),
        run_at=now,
        workspace_id=admin.workspace_id,
    )
    await auth.unit_of_work.commit()
    return SentInvitation(
        email=email, role=command.role, requires_review=requires_review, expires_at=expires_at
    )
