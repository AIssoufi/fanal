"""Bodies of the routes of the social accounts."""

import uuid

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
        "be reconnected.",
        examples=[AccountStatus.CONNECTED],
    )


class AccountListResponse(BaseModel):
    """Social accounts of the workspace, in the order of the networks: Facebook, LinkedIn,
    YouTube, TikTok, X, then by name."""

    items: list[AccountResponse]
