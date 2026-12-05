"""Social accounts of the workspaces, in Postgres."""

import uuid
from datetime import datetime

from sqlalchemy import Row, and_, func, select, update
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import Post, PostTarget, SocialAccount
from fanal.application.accounts.ports import AccountActivity, GrantedAccount, StoredSocialAccount
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import (
    AccountSettings,
    AccountStatus,
    Network,
    saved_settings,
    settings_of,
)

NETWORK_ORDER = {network: index for index, network in enumerate(Network)}
"""Rank of each network in the order of the design system, which the accounts follow."""


def account_order(account: StoredSocialAccount) -> tuple[int, str]:
    """Return the sort key of an account: its network, then its name."""
    return (NETWORK_ORDER[account.network], account.display_name)


ACCOUNT_COLUMNS = (
    SocialAccount.id,
    SocialAccount.network,
    SocialAccount.display_name,
    SocialAccount.handle,
    SocialAccount.status,
    SocialAccount.expires_at,
    SocialAccount.settings,
)
"""Columns of an account, without its token."""


AccountRow = Row[uuid.UUID, Network, str, str, AccountStatus, datetime | None, dict[str, object]]
"""Row of `ACCOUNT_COLUMNS`."""

IS_LISTED = SocialAccount.status != AccountStatus.DISCONNECTED
"""Condition of the accounts that the workspace still has: the disconnected ones only stay for
the posts that went out on them."""


def account_of(row: AccountRow) -> StoredSocialAccount:
    """Return the account of a row of `ACCOUNT_COLUMNS`."""
    account_id, network, display_name, handle, status, expires_at, settings = row
    return StoredSocialAccount(
        id=account_id,
        network=network,
        display_name=display_name,
        handle=handle,
        status=status,
        expires_at=expires_at,
        settings=settings_of(settings),
    )


class SqlSocialAccountRepository:
    """Social accounts, read and written in the session of a request; their tokens are written,
    never read back here."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def list_for_workspace(self, workspace_id: uuid.UUID) -> list[StoredSocialAccount]:
        """Return the accounts of a workspace, but the disconnected ones, in the order of the
        networks of the design system, then by name."""
        rows = await self._session.execute(
            select(*ACCOUNT_COLUMNS).where(SocialAccount.workspace_id == workspace_id, IS_LISTED)
        )
        return sorted((account_of(row) for row in rows.all()), key=account_order)

    async def count_activity(
        self, *, workspace_id: uuid.UUID, published_since: datetime
    ) -> dict[uuid.UUID, AccountActivity]:
        """Return the posts published on each account of a workspace since a time, and its
        scheduled posts whose target waits, for the accounts that have any."""
        is_published = and_(
            PostTarget.status == TargetStatus.PUBLISHED,
            PostTarget.published_at >= published_since,
        )
        is_waiting = and_(
            Post.status == PostStatus.SCHEDULED, PostTarget.status == TargetStatus.PENDING
        )
        rows = await self._session.execute(
            select(
                PostTarget.social_account_id,
                func.count().filter(is_published),
                func.count().filter(is_waiting),
            )
            .join(Post, Post.id == PostTarget.post_id)
            .where(PostTarget.workspace_id == workspace_id)
            .group_by(PostTarget.social_account_id)
        )
        return {
            account_id: AccountActivity(published=published, scheduled=scheduled)
            for account_id, published, scheduled in rows.all()
            if published or scheduled
        }

    async def find_account(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> StoredSocialAccount | None:
        """Return the account of an id in a workspace, or none, as for a disconnected account."""
        row = (
            await self._session.execute(
                select(*ACCOUNT_COLUMNS).where(
                    SocialAccount.id == account_id,
                    SocialAccount.workspace_id == workspace_id,
                    IS_LISTED,
                )
            )
        ).one_or_none()
        return None if row is None else account_of(row)

    async def save_settings(
        self,
        *,
        workspace_id: uuid.UUID,
        account_id: uuid.UUID,
        display_name: str,
        settings: AccountSettings,
        now: datetime,
    ) -> None:
        """Save the name of an account in Fanal and its settings, changed at `now`."""
        await self._session.execute(
            update(SocialAccount)
            .where(SocialAccount.id == account_id, SocialAccount.workspace_id == workspace_id)
            .values(display_name=display_name, settings=saved_settings(settings), updated_at=now)
        )

    async def disconnect(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID, now: datetime
    ) -> None:
        """Mark an account as disconnected and forget its token and its end, at `now`."""
        await self._session.execute(
            update(SocialAccount)
            .where(SocialAccount.id == account_id, SocialAccount.workspace_id == workspace_id)
            .values(
                status=AccountStatus.DISCONNECTED,
                token_encrypted=None,
                expires_at=None,
                updated_at=now,
            )
        )

    async def save_grant(
        self,
        *,
        workspace_id: uuid.UUID,
        network: Network,
        account_id: uuid.UUID | None,
        grant: GrantedAccount,
        token_encrypted: bytes,
        now: datetime,
    ) -> uuid.UUID:
        """Connect the account that a network granted, and return its id: renew the account of
        the id, or else the account of the same network and handle, disconnected or not, which
        keeps its name in Fanal and its settings, or add one."""
        token = {
            "token_encrypted": token_encrypted,
            "expires_at": grant.expires_at,
            "status": AccountStatus.CONNECTED,
            "updated_at": now,
        }
        if account_id is not None:
            renewed = await self._session.execute(
                update(SocialAccount)
                .where(SocialAccount.id == account_id, SocialAccount.workspace_id == workspace_id)
                .values(**token)
                .returning(SocialAccount.id)
            )
            found = renewed.scalar_one_or_none()
            if found is not None:
                return found
        identity = {"display_name": grant.display_name, "handle": grant.handle}
        statement = (
            insert(SocialAccount)
            .values(workspace_id=workspace_id, network=network, **identity, **token)
            .on_conflict_do_update(
                index_elements=[
                    SocialAccount.workspace_id,
                    SocialAccount.network,
                    SocialAccount.handle,
                ],
                set_=token,
            )
            .returning(SocialAccount.id)
        )
        return (await self._session.execute(statement)).scalar_one()
