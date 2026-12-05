"""Statistics in Postgres: the published targets and their daily figures."""

import uuid
from collections.abc import Sequence
from datetime import date, datetime

from sqlalchemy import ColumnElement, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import Post, PostTarget, SocialAccount, StatsDaily
from fanal.application.stats.ports import DailyStats, Publication, PublishedTarget
from fanal.domain.posts import TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.stats import DailyFigures, TargetDay


class SqlStats:
    """Reads the published targets of every workspace and keeps their figures."""

    def __init__(self, session: AsyncSession) -> None:
        """Work in the transaction of `session`, which the use case commits."""
        self._session = session

    async def list_published_targets(
        self, *, since: datetime, until: datetime
    ) -> list[PublishedTarget]:
        """Return the published targets with an id on their network, published from `since`
        included to `until` excluded, the oldest first; a target without its id on the network
        is left out."""
        query = (
            select(
                PostTarget.id,
                PostTarget.workspace_id,
                SocialAccount.network,
                PostTarget.external_id,
                PostTarget.published_at,
            )
            .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
            .where(
                PostTarget.status == TargetStatus.PUBLISHED,
                PostTarget.published_at >= since,
                PostTarget.published_at < until,
            )
            .order_by(PostTarget.published_at, PostTarget.id)
        )
        rows = (await self._session.execute(query)).all()
        return [
            PublishedTarget(
                id=target_id,
                workspace_id=workspace_id,
                network=network,
                external_id=external_id,
                published_at=published_at,
            )
            for target_id, workspace_id, network, external_id, published_at in rows
            if external_id is not None and published_at is not None
        ]

    async def save_daily_stats(self, rows: Sequence[DailyStats]) -> None:
        """Keep the figures of each target on its day, replacing those already kept."""
        if not rows:
            return
        values = [
            {
                "post_target_id": row.target_id,
                "workspace_id": row.workspace_id,
                "day": row.day,
                "impressions": row.figures.impressions,
                "interactions": row.figures.interactions,
            }
            for row in rows
        ]
        statement = insert(StatsDaily).values(values)
        await self._session.execute(
            statement.on_conflict_do_update(
                index_elements=[StatsDaily.post_target_id, StatsDaily.day],
                set_={
                    "impressions": statement.excluded.impressions,
                    "interactions": statement.excluded.interactions,
                },
            )
        )


class SqlStatsReader:
    """Reads the figures and the published posts of one workspace, in the session of a
    request."""

    def __init__(self, session: AsyncSession) -> None:
        """Read in the transaction of `session`."""
        self._session = session

    async def list_account_networks(self, workspace_id: uuid.UUID) -> list[Network]:
        """Return the network of each account of the workspace, the disconnected ones left out."""
        query = select(SocialAccount.network).where(
            SocialAccount.workspace_id == workspace_id,
            SocialAccount.status != AccountStatus.DISCONNECTED,
        )
        return list((await self._session.scalars(query)).all())

    async def list_target_days(
        self, *, workspace_id: uuid.UUID, start: date, end: date
    ) -> list[TargetDay]:
        """Return the figures of the targets of the workspace on each day from `start` to `end`,
        both included."""
        query = (
            select(
                StatsDaily.post_target_id,
                SocialAccount.network,
                StatsDaily.day,
                StatsDaily.impressions,
                StatsDaily.interactions,
            )
            .join(PostTarget, PostTarget.id == StatsDaily.post_target_id)
            .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
            .where(
                StatsDaily.workspace_id == workspace_id,
                StatsDaily.day >= start,
                StatsDaily.day <= end,
            )
        )
        rows = (await self._session.execute(query)).all()
        return [
            TargetDay(
                target_id=target_id,
                network=network,
                day=day,
                figures=DailyFigures(impressions=impressions, interactions=interactions),
            )
            for target_id, network, day, impressions, interactions in rows
        ]

    async def list_publications(
        self, *, workspace_id: uuid.UUID, since: datetime, until: datetime
    ) -> list[Publication]:
        """Return the targets of the workspace published from `since` included to `until`
        excluded."""
        return await self._publications(
            PostTarget.workspace_id == workspace_id,
            PostTarget.published_at >= since,
            PostTarget.published_at < until,
        )

    async def find_publications(
        self, *, workspace_id: uuid.UUID, target_ids: Sequence[uuid.UUID]
    ) -> list[Publication]:
        """Return the published targets of the workspace among these ids, in any order."""
        return await self._publications(
            PostTarget.workspace_id == workspace_id, PostTarget.id.in_(target_ids)
        )

    async def _publications(self, *conditions: ColumnElement[bool]) -> list[Publication]:
        """Return the published targets that meet the conditions, with their post."""
        query = (
            select(
                PostTarget.id,
                PostTarget.post_id,
                SocialAccount.network,
                PostTarget.published_at,
                Post.title,
                Post.body,
            )
            .join(SocialAccount, SocialAccount.id == PostTarget.social_account_id)
            .join(Post, Post.id == PostTarget.post_id)
            .where(PostTarget.status == TargetStatus.PUBLISHED, *conditions)
        )
        rows = (await self._session.execute(query)).all()
        return [
            Publication(
                target_id=target_id,
                post_id=post_id,
                network=network,
                published_at=published_at,
                title=title,
                body=body,
            )
            for target_id, post_id, network, published_at, title, body in rows
            if published_at is not None
        ]
