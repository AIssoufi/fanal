"""Bodies of the routes of the team."""

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from fanal.api.auth.schemas import (
    EXAMPLE_EMAIL,
    EXAMPLE_NAME,
    EXAMPLE_PASSWORD,
    EXAMPLE_WORKSPACE,
    Email,
)
from fanal.domain.passwords import PASSWORD_MAX_LENGTH
from fanal.domain.users import EMAIL_MAX_LENGTH, NAME_MAX_LENGTH
from fanal.domain.workspaces import Role

EXAMPLE_GUEST_EMAIL = "lea@maisonlumen.fr"
"""Address of Léa, whom the InviteMember mockup invites."""

EXAMPLE_GUEST_NAME = "Léa Moreau"

EXAMPLE_EXPIRES_AT = "2026-12-12T08:00:00Z"
"""End of an invitation sent on 5 December 2026, as the Invitation mockup tells it."""

INVITATION_TOKEN_MAX_LENGTH = 64
"""Longest token of an invitation that the API reads: those it hands out have 43 characters."""

REVIEW_DESCRIPTION = (
    "Whether the posts of the member go through a review before they go out. Only an editor's "
    "do: for an admin or a viewer, the API keeps `false`."
)
"""What `requires_review` means, for the descriptions of the bodies."""


class MemberResponse(BaseModel):
    """Member of the workspace, as the "Équipe" section of the Accounts mockup lists them."""

    user_id: uuid.UUID
    name: str = Field(examples=[EXAMPLE_NAME])
    email: str = Field(examples=[EXAMPLE_EMAIL])
    role: Role
    requires_review: bool = Field(description=REVIEW_DESCRIPTION)
    joined_at: datetime = Field(description="When the member joined the workspace, in UTC.")


class MemberListResponse(BaseModel):
    """Members of the workspace, in the order they joined it."""

    items: list[MemberResponse]


class MemberUpdateRequest(BaseModel):
    """What an admin changes of a member; a field left out keeps its value."""

    model_config = ConfigDict(
        json_schema_extra={"examples": [{"role": "editor", "requires_review": True}]}
    )

    role: Role | None = Field(default=None, description="New role of the member.")
    requires_review: bool | None = Field(default=None, description=REVIEW_DESCRIPTION)


class InvitationRequest(BaseModel):
    """Dialog "Inviter un membre" of the InviteMember mockup."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [{"email": EXAMPLE_GUEST_EMAIL, "role": "editor", "requires_review": True}]
        }
    )

    email: Email = Field(
        max_length=EMAIL_MAX_LENGTH,
        description="Address of the person to invite. Stored in lowercase.",
        examples=[EXAMPLE_GUEST_EMAIL],
    )
    role: Role = Field(description="Role that the person gets once they accept.")
    requires_review: bool = Field(
        default=False,
        description=f'"Faire valider ses publications avant envoi". {REVIEW_DESCRIPTION}',
    )


class InvitationResponse(BaseModel):
    """Invitation sent, as "C’est envoyé" tells it."""

    email: str = Field(examples=[EXAMPLE_GUEST_EMAIL])
    role: Role
    requires_review: bool = Field(description=REVIEW_DESCRIPTION)
    expires_at: datetime = Field(description="End of the validity of the link, 7 days on, in UTC.")


class AccessRequestResponse(BaseModel):
    """Request of the editor role sent, as "Demande envoyée à Camille Roux" tells it."""

    admin_name: str = Field(
        description="Name of the admin who receives the request: the first who joined the "
        "workspace.",
        examples=[EXAMPLE_NAME],
    )


class InvitationPreviewResponse(BaseModel):
    """What the page of an invitation shows before the person accepts it."""

    email: str = Field(description="Address that was invited.", examples=[EXAMPLE_GUEST_EMAIL])
    workspace_name: str = Field(examples=[EXAMPLE_WORKSPACE])
    invited_by: str | None = Field(
        description="Name of the admin who sent it; null once their account is gone.",
        examples=[EXAMPLE_NAME],
    )
    role: Role
    requires_review: bool = Field(description=REVIEW_DESCRIPTION, examples=[True])
    expires_at: datetime = Field(
        description="Until when the invitation may be accepted, in UTC: seven days after it "
        "was sent.",
        examples=[EXAMPLE_EXPIRES_AT],
    )
    has_account: bool = Field(
        description="Whether the address has an account already: it then accepts with its "
        "password, without a name."
    )


class InvitationAcceptRequest(BaseModel):
    """Form of the page of an invitation."""

    model_config = ConfigDict(
        json_schema_extra={"examples": [{"name": EXAMPLE_GUEST_NAME, "password": EXAMPLE_PASSWORD}]}
    )

    name: str | None = Field(
        default=None,
        max_length=NAME_MAX_LENGTH,
        description="First name and last name of a new account, not blank (`blank_name`). "
        "Ignored when the address has an account.",
        examples=[EXAMPLE_GUEST_NAME],
    )
    password: str = Field(
        min_length=1,
        max_length=PASSWORD_MAX_LENGTH,
        description="Password of a new account, which follows the rules of the sign-up "
        "(`password_rules`), or the password of the account of the address.",
        examples=[EXAMPLE_PASSWORD],
    )
