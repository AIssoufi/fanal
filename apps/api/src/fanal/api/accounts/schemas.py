"""Bodies of the routes of the social accounts."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from fanal.domain.social_accounts import AccountStatus, Network

EXAMPLE_ACCOUNT_ID = uuid.UUID("9e8d7c6b-5a4f-4e3d-8c2b-1a0f9e8d7c6b")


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
