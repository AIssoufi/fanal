"""Bodies of the authentication routes, checked against the rules of the domain."""

import uuid
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field
from pydantic_core import PydanticCustomError

from fanal.domain.passwords import (
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    broken_password_rules,
)
from fanal.domain.sessions import ACCESS_TOKEN_LIFETIME
from fanal.domain.users import (
    EMAIL_MAX_LENGTH,
    NAME_MAX_LENGTH,
    is_complete_email,
    is_valid_name,
    normalize_email,
    normalize_name,
)
from fanal.domain.workspaces import Role

# Examples of the API documentation: Camille Roux, admin of Maison Lumen in the mockups.
EXAMPLE_NAME = "Camille Roux"
EXAMPLE_EMAIL = "camille@maisonlumen.fr"
EXAMPLE_PASSWORD = "Lanterne2026"  # noqa: S105 (example of the API documentation, of no account)
EXAMPLE_WORKSPACE = "Maison Lumen"


def check_name(value: str) -> str:
    """Return the name without surrounding blanks.

    Raises:
        PydanticCustomError: `blank_name` when nothing but blanks remains.
    """
    name = normalize_name(value)
    if not is_valid_name(name):
        raise PydanticCustomError("blank_name", "Give a name that is not blank.")
    return name


def check_email(value: str) -> str:
    """Return the address in lowercase, without surrounding blanks.

    Raises:
        PydanticCustomError: `incomplete_email` when it lacks a name, an at sign or a domain
            with a dot.
    """
    email = normalize_email(value)
    if not is_complete_email(email):
        raise PydanticCustomError(
            "incomplete_email", "Give a complete e-mail address, such as name@example.fr."
        )
    return email


def check_password(value: str) -> str:
    """Return the password when it follows every rule.

    Raises:
        PydanticCustomError: `password_rules`, with the broken rules in its context.
    """
    broken = broken_password_rules(value)
    if broken:
        raise PydanticCustomError(
            "password_rules",
            "The password breaks these rules: {rules}.",
            {"rules": ", ".join(broken)},
        )
    return value


Name = Annotated[
    str,
    Field(min_length=1, max_length=NAME_MAX_LENGTH),
    AfterValidator(check_name),
]
"""Name of a person or a workspace: not blank, without surrounding blanks."""

NewPassword = Annotated[
    str,
    Field(
        min_length=PASSWORD_MIN_LENGTH,
        max_length=PASSWORD_MAX_LENGTH,
        description=(
            f"{PASSWORD_MIN_LENGTH} to {PASSWORD_MAX_LENGTH} characters, with a digit (0-9) "
            "and a capital letter (A-Z)."
        ),
        examples=[EXAMPLE_PASSWORD],
    ),
    AfterValidator(check_password),
]
"""Password chosen by a user, following the rules of `fanal.domain.passwords`."""


class SignUpRequest(BaseModel):
    """Form "Créer un compte"."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {
                    "name": EXAMPLE_NAME,
                    "email": EXAMPLE_EMAIL,
                    "password": EXAMPLE_PASSWORD,
                    "workspace_name": EXAMPLE_WORKSPACE,
                }
            ]
        }
    )

    name: Name = Field(description="First name and last name of the user.", examples=[EXAMPLE_NAME])
    email: Annotated[str, AfterValidator(check_email)] = Field(
        max_length=EMAIL_MAX_LENGTH,
        description="E-mail address, which signs in. Stored in lowercase.",
        examples=[EXAMPLE_EMAIL],
    )
    password: NewPassword
    workspace_name: Name = Field(
        description="Name of the brand or company, which becomes the name of the workspace.",
        examples=[EXAMPLE_WORKSPACE],
    )


class LoginRequest(BaseModel):
    """Form "Se connecter"."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [{"email": EXAMPLE_EMAIL, "password": EXAMPLE_PASSWORD, "remember": True}]
        }
    )

    email: str = Field(
        max_length=EMAIL_MAX_LENGTH,
        description="E-mail address of the account, in any case.",
        examples=[EXAMPLE_EMAIL],
    )
    password: str = Field(
        min_length=1,
        max_length=PASSWORD_MAX_LENGTH,
        description="Password of the account.",
        examples=[EXAMPLE_PASSWORD],
    )
    remember: bool = Field(
        default=False,
        description=(
            'Box "Rester connecté sur cet ordinateur": the session then lasts 30 days without '
            "activity, instead of ending with the browser."
        ),
    )


class SessionUser(BaseModel):
    """User of a session."""

    id: uuid.UUID
    email: str = Field(examples=[EXAMPLE_EMAIL])
    name: str = Field(examples=[EXAMPLE_NAME])


class SessionWorkspace(BaseModel):
    """Workspace that a session opens on, with the role of the user there."""

    id: uuid.UUID
    name: str = Field(examples=[EXAMPLE_WORKSPACE])
    role: Role


class SessionResponse(BaseModel):
    """Session that opened or was renewed. Its refresh token is in the `fanal_refresh` cookie."""

    access_token: str = Field(
        description="JWT to send in the `Authorization: Bearer` header. Keep it in memory only."
    )
    token_type: Literal["bearer"] = Field(default="bearer", description="Always `bearer`.")
    expires_in: int = Field(
        description="Seconds before the access token expires; then renew the session.",
        examples=[int(ACCESS_TOKEN_LIFETIME.total_seconds())],
    )
    user: SessionUser
    workspace: SessionWorkspace
