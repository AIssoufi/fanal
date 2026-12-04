"""What the use cases of the social accounts read and depend on."""

import uuid
from dataclasses import dataclass
from typing import Protocol

from fanal.application.members import MemberDirectory
from fanal.domain.social_accounts import AccountStatus, Network


@dataclass(frozen=True)
class StoredSocialAccount:
    """Social account connected to a workspace, without its token."""

    id: uuid.UUID
    network: Network
    display_name: str
    """Name of the account on the network, such as "Maison Lumen"."""
    handle: str
    """Handle of the account on the network, such as "@maisonlumen"."""
    status: AccountStatus


class SocialAccountRepository(Protocol):
    """Social accounts of the workspaces."""

    async def list_for_workspace(self, workspace_id: uuid.UUID) -> list[StoredSocialAccount]:
        """Return the accounts of a workspace, in the order of the networks of the design
        system, then by name."""
        ...


@dataclass(frozen=True)
class AccountServices:
    """Everything that the use cases of the social accounts depend on."""

    accounts: SocialAccountRepository
    members: MemberDirectory
