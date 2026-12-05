"""Statistics in Postgres: the published targets and their daily figures."""

from collections.abc import Sequence
from datetime import datetime

from sqlalchemy import select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import PostTarget, SocialAccount, StatsDaily
from fanal.application.stats.ports import DailyStats, PublishedTarget
from fanal.domain.posts import TargetStatus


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
