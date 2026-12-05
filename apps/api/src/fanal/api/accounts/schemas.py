"""Bodies of the routes of the social accounts."""

import uuid
from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints
from pydantic.config import JsonDict

from fanal.api.auth.schemas import check_name
from fanal.domain.social_accounts import (
    ACCOUNT_NAME_MAX_LENGTH,
    SIGNATURE_MAX_LENGTH,
    SLOT_PATTERN,
    SLOTS_MAX_COUNT,
    AccountStatus,
    Network,
)

EXAMPLE_ACCOUNT_ID = uuid.UUID("9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b")

EXAMPLE_SLOTS = ["09:30", "12:00", "18:00"]

EXAMPLE_SIGNATURE = "Maison Lumen, atelier de luminaires · #maisonlumen"

EXAMPLE_UPDATE: JsonDict = {
    "display_name": "Maison Lumen",
    "slots": ["09:30", "12:00", "18:00"],
    "signature": EXAMPLE_SIGNATURE,
    "requires_review": True,
}
"""Change of every setting of an account, as the AccountSettings mockup saves it."""

AccountName = Annotated[
    str,
    Field(
        min_length=1,
        max_length=ACCOUNT_NAME_MAX_LENGTH,
        description=(
            f"Name of the account in Fanal, seen by the team only: up to "
            f"{ACCOUNT_NAME_MAX_LENGTH} characters, not blank, without its surrounding blanks. "
            "The name on the network does not change."
        ),
        examples=["Maison Lumen"],
    ),
    AfterValidator(check_name),
]
"""Name of a social account in Fanal."""

Slots = Annotated[
    list[Annotated[str, StringConstraints(pattern=SLOT_PATTERN.pattern)]],
    Field(
        max_length=SLOTS_MAX_COUNT,
        description=(
            f"Usual times of the posts on the account, `HH:MM` on 24 hours, up to "
            f"{SLOTS_MAX_COUNT}, in the time zone of the user who schedules: the scheduling "
            "offers them first. Answered sorted, each once."
        ),
        examples=[EXAMPLE_SLOTS],
    ),
]
"""Usual slots of a social account."""

Signature = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=SIGNATURE_MAX_LENGTH),
    Field(
        description=(
            f"Text added at the end of the posts on the account, up to {SIGNATURE_MAX_LENGTH} "
            "characters once its surrounding blanks are removed. Blank adds nothing."
        ),
        examples=[EXAMPLE_SIGNATURE],
    ),
]
"""Signature of a social account."""

RequiresReview = Annotated[
    bool,
    Field(
        description=(
            "Whether the posts of the editors on the account go through a review by an admin."
        ),
        examples=[True],
    ),
]
"""Review of the posts of the editors on a social account."""


class AccountSettingsResponse(BaseModel):
    """Settings of a social account in Fanal, which the network does not know."""

    slots: Slots
    signature: Signature
    requires_review: RequiresReview


class AccountResponse(BaseModel):
    """Social account connected to the workspace, without its token."""

    id: uuid.UUID = Field(examples=[EXAMPLE_ACCOUNT_ID])
    network: Network = Field(examples=[Network.LINKEDIN])
    display_name: str = Field(
        description="Name of the account on the network.", examples=["Maison Lumen"]
    )
    handle: str = Field(
        description="Handle of the account on the network.", examples=["Page entreprise"]
    )
    status: AccountStatus = Field(
        description="`connected` while Fanal can publish with it; `expired` once it needs to "
        "be reconnected, as soon as its token has ended.",
        examples=[AccountStatus.CONNECTED],
    )
    expires_at: datetime | None = Field(
        description=(
            "End of the token of the account, in UTC: from then on it is expired, and its posts "
            "fail until it is reconnected. None when the token lasts."
        ),
        examples=["2026-12-08T08:00:00Z"],
    )
    published_this_month: int = Field(
        description=(
            "Posts published on the account since the start of the month, in the time zone of "
            "the profile of the signed-in user."
        ),
        examples=[9],
    )
    scheduled: int = Field(
        description="Scheduled posts that wait to go out on the account.", examples=[5]
    )
    settings: AccountSettingsResponse


class AccountUpdateRequest(BaseModel):
    """New name in Fanal and settings of a social account. A field left out, or null, keeps its
    value; new slots replace the old ones."""

    model_config = ConfigDict(json_schema_extra={"examples": [EXAMPLE_UPDATE, {"signature": ""}]})

    display_name: AccountName | None = None
    slots: Slots | None = None
    signature: Signature | None = None
    requires_review: RequiresReview | None = None


EXAMPLE_AUTHORIZE_URL = (
    "https://api.fanal.issoufi.fr/simulator/linkedin/authorize?response_type=code&client_id=fanal"
    "&redirect_uri=https%3A%2F%2Fapi.fanal.issoufi.fr%2Faccounts%2Fcallback%2Flinkedin"
    "&scope=publish+read_stats&state=Zq3k…&code_challenge=E9Mel…&code_challenge_method=S256"
    "&login_hint=Maison+Lumen"
)


class AuthorizationResponse(BaseModel):
    """Address where the admin lets Fanal publish to an account of a network."""

    authorize_url: str = Field(
        description=(
            "Address of the authorization page of the network, with the state and the PKCE "
            "challenge of the connection. The web app sends the browser there; the network then "
            "sends it back to `GET /accounts/callback/{network}` within ten minutes."
        ),
        examples=[EXAMPLE_AUTHORIZE_URL],
    )


class AccountListResponse(BaseModel):
    """Social accounts of the workspace, in the order of the networks: Facebook, LinkedIn,
    YouTube, TikTok, X, then by name."""

    items: list[AccountResponse]
