"""Bodies of the authentication routes, checked against the rules of the domain."""

import uuid
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict, Field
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
EXAMPLE_RESET_TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (of no link)
EXAMPLE_RETURN_PATH = "/calendrier?vue=semaine"
EXAMPLE_GOOGLE_EMAIL = "jade.morel@gmail.com"
EXAMPLE_GOOGLE_NAME = "Jade Morel"
EXAMPLE_GOOGLE_URL = (
    "https://accounts.google.com/o/oauth2/v2/auth?client_id=1234-abcd.apps.googleusercontent.com"
    "&redirect_uri=https%3A%2F%2Fapi.fanal.issoufi.fr%2Fauth%2Fgoogle%2Fcallback"
    "&response_type=code&scope=openid+email+profile&state=Xy3kQ9&nonce=Lm7pR2"
    "&code_challenge=E9Melhoa"
    "&code_challenge_method=S256&prompt=select_account"
)

RESET_TOKEN_MAX_LENGTH = 64
"""Longest token of a password reset link that the API reads: those it hands out have 43
characters."""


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


def check_terms(value: object) -> bool:
    """Return the acceptance of the terms when it is exactly `true`.

    Raises:
        PydanticCustomError: `terms_not_accepted` for anything else, such as `false`, `null`, a
            missing value or a text.
    """
    if value is not True:
        raise PydanticCustomError(
            "terms_not_accepted", "Accept the terms of use and the privacy policy."
        )
    return value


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


Email = Annotated[str, AfterValidator(check_email)]
"""E-mail address following the rules of `fanal.domain.users`, in lowercase, without surrounding
blanks."""


class GoogleSignInRequest(BaseModel):
    """Button "Continuer avec Google" of the sign-in page, or of the session expired dialog of an
    account without a password."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [
                {"remember": True, "return_path": EXAMPLE_RETURN_PATH},
                {"remember": False, "return_path": EXAMPLE_RETURN_PATH, "email": EXAMPLE_EMAIL},
            ]
        }
    )

    remember: bool = Field(
        default=False,
        description=(
            'Box "Rester connecté sur cet ordinateur" when the button is pressed: the session '
            "then lasts 30 days without activity, instead of ending with the browser."
        ),
    )
    return_path: str | None = Field(
        default=None,
        description=(
            "Page of the web app to open once signed in, with its search: the dashboard when "
            "missing, or when it would lead out of the web app."
        ),
        examples=[EXAMPLE_RETURN_PATH],
    )
    email: Email | None = Field(
        default=None,
        max_length=EMAIL_MAX_LENGTH,
        description=(
            "Address of the account that signs in again, from the session expired dialog of an "
            "account without a password. Google offers that account first, and no session "
            "opens when Google verifies another address: the browser goes to "
            "`/connexion?echec=erreur`. Any account of the address that Google verifies when "
            "missing."
        ),
        examples=[EXAMPLE_EMAIL],
    )


class GoogleAuthorizationResponse(BaseModel):
    """Address of Google where the user picks their account."""

    authorize_url: str = Field(
        description=(
            "Page of Google, with the state, the nonce and the PKCE challenge of the sign-in. "
            "The web app sends the browser there; Google then sends it back to "
            "`GET /auth/google/callback` within ten minutes."
        ),
        examples=[EXAMPLE_GOOGLE_URL],
    )


class GoogleSignUpResponse(BaseModel):
    """Address that Google verified without an account, for the step of the sign-up."""

    email: str = Field(
        description="Address that Google verified, which becomes the one of the account.",
        examples=[EXAMPLE_GOOGLE_EMAIL],
    )
    name: str | None = Field(
        description=(
            "Name that Google gave, which becomes the one of the account; `null` when Google "
            "gave none, or one blank or longer than 120 characters: the step then asks for it."
        ),
        examples=[EXAMPLE_GOOGLE_NAME],
    )


class GoogleSignUpRequest(BaseModel):
    """Form "Finir votre inscription", after a sign-in with Google at an address without an
    account."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [{"workspace_name": EXAMPLE_WORKSPACE, "accept_terms": True}],
        }
    )

    name: Name | None = Field(
        default=None,
        description=(
            "First name and last name of the user, needed only when Google gave no name; "
            "ignored otherwise."
        ),
        examples=[EXAMPLE_GOOGLE_NAME],
    )
    workspace_name: Name = Field(
        description="Name of the brand or company, which becomes the name of the workspace.",
        examples=[EXAMPLE_WORKSPACE],
    )
    accept_terms: Annotated[bool, BeforeValidator(check_terms)] = Field(
        default=False,
        validate_default=True,
        description=(
            "Box \"J'accepte les conditions d'utilisation et la politique de confidentialité\": "
            "must be `true`, or the API answers 422 with the code `terms_not_accepted`."
        ),
        examples=[True],
    )


class SessionUser(BaseModel):
    """User of a session."""

    id: uuid.UUID
    email: str = Field(examples=[EXAMPLE_EMAIL])
    name: str = Field(examples=[EXAMPLE_NAME])
    is_demo: bool = Field(
        description=(
            "Whether the user is Visiteur Démo, the shared account of the demo "
            "(`POST /auth/demo`): the web app then shows the banner of the demo and locks its "
            "address and password."
        ),
        examples=[False],
    )
    has_password: bool = Field(
        description=(
            "Whether the user has a password. An account created with Google has none until a "
            "password reset: when its session expires, the web app offers to sign in again with "
            "Google instead of a password."
        ),
        examples=[True],
    )


class SessionWorkspace(BaseModel):
    """Workspace that a session opens on, with the role of the user there."""

    id: uuid.UUID
    name: str = Field(examples=[EXAMPLE_WORKSPACE])
    role: Role
    requires_review: bool = Field(
        description=(
            "Whether the posts of the user go through a review: they submit a post "
            "(`POST /posts/{post_id}/submit`) instead of scheduling or publishing it. Only an "
            "editor's do, when an admin asked for it."
        ),
        examples=[False],
    )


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


ResetToken = Annotated[
    str,
    Field(
        min_length=1,
        max_length=RESET_TOKEN_MAX_LENGTH,
        description="Token of the link, from the `jeton` parameter of the page it opens.",
        examples=[EXAMPLE_RESET_TOKEN],
    ),
]
"""Token of a password reset link."""


class PasswordResetRequest(BaseModel):
    """Form "Mot de passe oublié"."""

    model_config = ConfigDict(json_schema_extra={"examples": [{"email": EXAMPLE_EMAIL}]})

    email: Email = Field(
        max_length=EMAIL_MAX_LENGTH,
        description="Address of the account, in any case.",
        examples=[EXAMPLE_EMAIL],
    )


class PasswordResetLink(BaseModel):
    """Password reset link, as the page that it opens reads it."""

    model_config = ConfigDict(json_schema_extra={"examples": [{"token": EXAMPLE_RESET_TOKEN}]})

    token: ResetToken


class PasswordResetAccount(BaseModel):
    """Account of a valid password reset link."""

    email: str = Field(description="Address of the account.", examples=[EXAMPLE_EMAIL])


class PasswordResetConfirmRequest(BaseModel):
    """Form "Nouveau mot de passe"."""

    model_config = ConfigDict(
        json_schema_extra={
            "examples": [{"token": EXAMPLE_RESET_TOKEN, "password": EXAMPLE_PASSWORD}]
        }
    )

    token: ResetToken
    password: NewPassword
