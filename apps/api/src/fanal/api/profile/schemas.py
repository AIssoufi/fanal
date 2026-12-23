"""Bodies of the profile routes, checked against the rules of the domain."""

import uuid
from datetime import UTC, datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field
from pydantic_core import PydanticCustomError

from fanal.api.auth.schemas import (
    EXAMPLE_EMAIL,
    EXAMPLE_NAME,
    EXAMPLE_PASSWORD,
    EXAMPLE_WORKSPACE,
    Email,
    Name,
    NewPassword,
)
from fanal.domain.passwords import PASSWORD_MAX_LENGTH
from fanal.domain.users import EMAIL_MAX_LENGTH, TIME_ZONE_MAX_LENGTH, is_known_time_zone

EXAMPLE_TIME_ZONE = "Europe/Paris"
EXAMPLE_NEW_PASSWORD = "Phare2027"  # noqa: S105 (example of the API documentation, of no account)
EXAMPLE_PASSWORD_CHANGED_AT = datetime(2026, 9, 3, 7, 30, tzinfo=UTC)
EXAMPLE_SESSION_STARTED_AT = datetime(2026, 12, 1, 8, 15, tzinfo=UTC)


def check_time_zone(value: str) -> str:
    """Return the name of a time zone that the API knows.

    Raises:
        PydanticCustomError: `unknown_time_zone` for any other name.
    """
    if not is_known_time_zone(value):
        raise PydanticCustomError(
            "unknown_time_zone", "Give an IANA time zone, such as Europe/Paris."
        )
    return value


TimeZone = Annotated[
    str,
    Field(
        max_length=TIME_ZONE_MAX_LENGTH,
        description="IANA time zone that the dates of the interface follow.",
        examples=[EXAMPLE_TIME_ZONE],
    ),
    AfterValidator(check_time_zone),
]
"""Name of a time zone, such as `Europe/Paris`."""


class ProfileResponse(BaseModel):
    """Profile of the signed-in user, as the page "Mon profil" shows it."""

    id: uuid.UUID
    email: str = Field(examples=[EXAMPLE_EMAIL])
    name: str = Field(examples=[EXAMPLE_NAME])
    time_zone: str = Field(
        description="IANA time zone that the dates of the interface follow.",
        examples=[EXAMPLE_TIME_ZONE],
    )
    password_changed_at: datetime = Field(
        description=(
            "When the user last chose their password, in UTC; for an account without one, when "
            "it was created."
        ),
        examples=[EXAMPLE_PASSWORD_CHANGED_AT],
    )
    has_password: bool = Field(
        description=(
            "Whether the user has a password. An account created with Google has none until it "
            'chooses one: the "Mot de passe" card then offers to choose one, without a current '
            "password (`POST /me/password`)."
        ),
        examples=[True],
    )
    session_started_at: datetime | None = Field(
        description=(
            "When the user signed in on this device, in UTC: the start of the session of the "
            "access token. None when the API no longer knows the session."
        ),
        examples=[EXAMPLE_SESSION_STARTED_AT],
    )
    is_demo: bool = Field(
        description=(
            "Whether the user is Visiteur Démo, the shared account of the demo: its address and "
            "password never change, and no e-mail leaves the demo."
        ),
        examples=[False],
    )


class ProfileUpdateRequest(BaseModel):
    """Form "Informations" of the profile. A field left out, or null, keeps its value."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {"name": EXAMPLE_NAME, "email": EXAMPLE_EMAIL, "time_zone": EXAMPLE_TIME_ZONE}
            ]
        }
    )

    name: Name | None = Field(
        default=None, description="First name and last name.", examples=[EXAMPLE_NAME]
    )
    email: Email | None = Field(
        default=None,
        max_length=EMAIL_MAX_LENGTH,
        description=(
            "E-mail address, which signs in, changed at once without a confirmation. Stored in "
            "lowercase."
        ),
        examples=[EXAMPLE_EMAIL],
    )
    time_zone: TimeZone | None = None


class PasswordChangeRequest(BaseModel):
    """Form of the "Mot de passe" card of the profile: "Modifier le mot de passe", or "Choisir un
    mot de passe" for an account without one."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {"current_password": EXAMPLE_PASSWORD, "new_password": EXAMPLE_NEW_PASSWORD},
                {"new_password": EXAMPLE_NEW_PASSWORD},
            ]
        }
    )

    current_password: str | None = Field(
        default=None,
        min_length=1,
        max_length=PASSWORD_MAX_LENGTH,
        description=(
            "Password of the account now. Required when the account has one (`has_password` of "
            "`GET /me`): without it, 422 with the code `missing`. An account without one, "
            "created with Google, leaves it out; one given is ignored."
        ),
        examples=[EXAMPLE_PASSWORD],
    )
    new_password: NewPassword


class DeletionPreviewResponse(BaseModel):
    """What the dialog "Supprimer votre compte ?" needs to say what leaves and what stays."""

    workspace_name: str = Field(description="Workspace of the user.", examples=[EXAMPLE_WORKSPACE])
    other_members: int = Field(
        ge=0,
        description=(
            "Members of the workspace besides the user; an invitation without an answer is not "
            "one. With none, the workspace is deleted with the account: its posts, its media and "
            "its accounts."
        ),
        examples=[2],
    )
    is_only_admin: bool = Field(
        description=(
            "Whether the user is the only admin of a workspace that has other members: the "
            "deletion is refused until another member is an admin."
        ),
        examples=[False],
    )


class DeletionRequest(BaseModel):
    """Dialog "Supprimer votre compte ?": one of the two proofs is enough."""

    model_config = ConfigDict(
        json_schema_extra={"examples": [{"password": EXAMPLE_PASSWORD}, {"password": None}]}
    )

    password: str | None = Field(
        default=None,
        min_length=1,
        max_length=PASSWORD_MAX_LENGTH,
        description=(
            "Password of the account. Null, or left out, after a confirmation with Google, whose "
            "proof is in the `fanal_deletion_proof` cookie."
        ),
        examples=[EXAMPLE_PASSWORD],
    )
