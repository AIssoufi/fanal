"""Reading an invitation, for the page that its link opens."""

from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.tokens import hash_token
from fanal.application.team.errors import InvitationNotFoundError
from fanal.application.team.ports import StoredInvitation, TeamServices
from fanal.domain.invitations import is_invitation_open
from fanal.domain.workspaces import Role


@dataclass(frozen=True)
class InvitationPreview:
    """What the page of an invitation shows before the person accepts it."""

    email: str
    workspace_name: str
    invited_by: str | None
    """Name of the admin who sent it; none once their account is gone."""
    role: Role
    requires_review: bool
    """Whether the posts of the member will go through a review: an editor's only, when asked."""
    expires_at: datetime
    """Until when the invitation may be accepted."""
    has_account: bool
    """Whether the address has an account already, which accepts with its password."""


async def find_open_invitation(
    *, token: str, services: TeamServices, for_update: bool = False
) -> StoredInvitation:
    """Return the invitation of a token while it may be accepted.

    Raises:
        InvitationNotFoundError: When no invitation has the token, or it was accepted or expired.
    """
    token_hash = hash_token(token)
    invitations = services.invitations
    invitation = await (
        invitations.find_for_update(token_hash) if for_update else invitations.find(token_hash)
    )
    if invitation is None:
        raise InvitationNotFoundError
    is_open = is_invitation_open(
        expires_at=invitation.expires_at,
        accepted_at=invitation.accepted_at,
        now=services.auth.clock.now(),
    )
    if not is_open:
        raise InvitationNotFoundError
    return invitation


async def read_invitation(*, token: str, services: TeamServices) -> InvitationPreview:
    """Return what the page of an invitation shows, while it may be accepted.

    Raises:
        InvitationNotFoundError: When no invitation has the token, or it was accepted or expired.
    """
    invitation = await find_open_invitation(token=token, services=services)
    user = await services.auth.accounts.find_user_by_email(invitation.email)
    return InvitationPreview(
        email=invitation.email,
        workspace_name=invitation.workspace_name,
        invited_by=invitation.invited_by,
        role=invitation.role,
        requires_review=invitation.requires_review,
        expires_at=invitation.expires_at,
        has_account=user is not None,
    )
