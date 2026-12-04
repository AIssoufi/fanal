"""Social accounts of the workspaces, in Postgres."""

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import SocialAccount
from fanal.application.accounts.ports import StoredSocialAccount
from fanal.domain.social_accounts import Network

NETWORK_ORDER = {network: index for index, network in enumerate(Network)}
"""Rank of each network in the order of the design system, which the accounts follow."""


def account_order(account: StoredSocialAccount) -> tuple[int, str]:
    """Return the sort key of an account: its network, then its name."""
    return (NETWORK_ORDER[account.network], account.display_name)


class SqlSocialAccountRepository:
    """Social accounts, read in the session of a request, without their tokens."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_workspace(self, workspace_id: uuid.UUID) -> list[StoredSocialAccount]:
        """Return the accounts of a workspace, in the order of the networks of the design
        system, then by name."""
        rows = await self._session.execute(
            select(
                SocialAccount.id,
                SocialAccount.network,
                SocialAccount.display_name,
                SocialAccount.handle,
                SocialAccount.status,
            ).where(SocialAccount.workspace_id == workspace_id)
        )
        accounts = [
            StoredSocialAccount(
                id=account_id,
                network=network,
                display_name=display_name,
                handle=handle,
                status=status,
            )
            for account_id, network, display_name, handle, status in rows.all()
        ]
        return sorted(accounts, key=account_order)
