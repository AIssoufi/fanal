"""Tests of the statistics in Postgres: the published targets of every workspace, and their
daily figures."""

import uuid
from collections.abc import AsyncIterator
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta

import pytest
from sqlalchemy import Engine, delete, select
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine

from fanal.adapters.database.models import (
    Post,
    PostTarget,
    SocialAccount,
    StatsDaily,
    Workspace,
)
from fanal.adapters.database.repositories.stats import SqlStats
from fanal.application.stats.ports import DailyStats, PublishedTarget
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures

pytestmark = [pytest.mark.database, pytest.mark.anyio]

SINCE = datetime(2026, 9, 6, tzinfo=UTC)
"""Start of the window of the collection of December 4."""

UNTIL = datetime(2026, 12, 5, tzinfo=UTC)
"""End of that window, excluded."""

DAY = date(2026, 12, 4)
"""Day of the figures of the tests."""


@dataclass(frozen=True)
class Workspaces:
    """Two workspaces of the tests, each with one account on each network."""

    lumen: uuid.UUID
    morel: uuid.UUID


@pytest.fixture
async def engine(migrated_engine: Engine) -> AsyncIterator[AsyncEngine]:
    """Async engine on the migrated database."""
    async_engine = create_async_engine(migrated_engine.url.render_as_string(hide_password=False))
    yield async_engine
    await async_engine.dispose()


@pytest.fixture
async def workspaces(engine: AsyncEngine) -> AsyncIterator[Workspaces]:
    """Two workspaces, deleted after the test with their posts and figures."""
    async with AsyncSession(engine) as session:
        lumen, morel = Workspace(name="Maison Lumen"), Workspace(name="Atelier Morel")
        session.add_all([lumen, morel])
        await session.flush()
        for workspace in (lumen, morel):
            session.add_all(
                SocialAccount(
                    workspace_id=workspace.id,
                    network=network,
                    display_name=workspace.name,
                    handle="@lumen",
                )
                for network in Network
            )
        ids = Workspaces(lumen=lumen.id, morel=morel.id)
        await session.commit()
    yield ids
    async with engine.begin() as connection:
        await connection.execute(delete(Workspace).where(Workspace.id.in_([ids.lumen, ids.morel])))


async def add_target(
    engine: AsyncEngine,
    *,
    workspace_id: uuid.UUID,
    target_id: uuid.UUID | None = None,
    network: Network = Network.FACEBOOK,
    published_at: datetime | None,
    status: TargetStatus = TargetStatus.PUBLISHED,
    external_id: str | None = "sim-1",
) -> uuid.UUID:
    """Add a post with one target on the account of a network, and return the id of the
    target."""
    async with AsyncSession(engine) as session:
        account_id = await session.scalar(
            select(SocialAccount.id).where(
                SocialAccount.workspace_id == workspace_id, SocialAccount.network == network
            )
        )
        assert account_id is not None
        post = Post(workspace_id=workspace_id, body="Arrivage", status=PostStatus.PUBLISHED)
        session.add(post)
        await session.flush()
        target = PostTarget(
            id=target_id or uuid.uuid4(),
            workspace_id=workspace_id,
            post_id=post.id,
            social_account_id=account_id,
            status=status,
            external_id=external_id,
            published_at=published_at,
        )
        session.add(target)
        await session.flush()
        target_id = target.id
        await session.commit()
    return target_id


async def list_targets(engine: AsyncEngine) -> list[PublishedTarget]:
    """Return the published targets of the window of December 4."""
    async with AsyncSession(engine) as session:
        return await SqlStats(session).list_published_targets(since=SINCE, until=UNTIL)


async def save(engine: AsyncEngine, *rows: DailyStats) -> None:
    """Keep figures and commit them."""
    async with AsyncSession(engine) as session:
        await SqlStats(session).save_daily_stats(rows)
        await session.commit()


async def saved_figures(engine: AsyncEngine, target_id: uuid.UUID) -> dict[date, tuple[int, int]]:
    """Return the figures kept for a target, by day."""
    async with AsyncSession(engine) as session:
        rows = await session.execute(
            select(StatsDaily.day, StatsDaily.impressions, StatsDaily.interactions).where(
                StatsDaily.post_target_id == target_id
            )
        )
        return {day: (impressions, interactions) for day, impressions, interactions in rows}


async def test_lists_the_published_targets_of_every_workspace_in_the_window(
    engine: AsyncEngine, workspaces: Workspaces
) -> None:
    last = await add_target(
        engine,
        workspace_id=workspaces.lumen,
        target_id=uuid.UUID(int=1),
        published_at=UNTIL - timedelta(microseconds=1),
    )
    first = await add_target(
        engine,
        workspace_id=workspaces.morel,
        target_id=uuid.UUID(int=3),
        network=Network.TIKTOK,
        published_at=SINCE,
        external_id="sim-first",
    )
    middle = await add_target(
        engine,
        workspace_id=workspaces.lumen,
        target_id=uuid.UUID(int=2),
        published_at=datetime(2026, 11, 1, tzinfo=UTC),
    )
    await add_target(engine, workspace_id=workspaces.lumen, published_at=UNTIL)
    await add_target(
        engine, workspace_id=workspaces.lumen, published_at=SINCE - timedelta(microseconds=1)
    )

    targets = await list_targets(engine)

    assert [target.id for target in targets] == [first, middle, last]
    assert targets[0] == PublishedTarget(
        id=first,
        workspace_id=workspaces.morel,
        network=Network.TIKTOK,
        external_id="sim-first",
        published_at=SINCE,
    )


@pytest.mark.parametrize(
    ("status", "external_id"),
    [
        (TargetStatus.PENDING, None),
        (TargetStatus.FAILED, None),
        (TargetStatus.PUBLISHED, None),
        (TargetStatus.PENDING, "sim-1"),
    ],
)
async def test_leaves_out_the_targets_not_published_on_their_network(
    engine: AsyncEngine, workspaces: Workspaces, status: TargetStatus, external_id: str | None
) -> None:
    await add_target(
        engine,
        workspace_id=workspaces.lumen,
        published_at=datetime(2026, 12, 1, tzinfo=UTC),
        status=status,
        external_id=external_id,
    )

    assert await list_targets(engine) == []


async def test_keeps_the_figures_then_replaces_them(
    engine: AsyncEngine, workspaces: Workspaces
) -> None:
    target_id = await add_target(
        engine, workspace_id=workspaces.lumen, published_at=datetime(2026, 12, 1, tzinfo=UTC)
    )

    def row(day: date, impressions: int) -> DailyStats:
        figures = DailyFigures(impressions=impressions, interactions=impressions // 10)
        return DailyStats(
            target_id=target_id, workspace_id=workspaces.lumen, day=day, figures=figures
        )

    await save(engine, row(DAY - timedelta(days=1), 300), row(DAY, 120))
    await save(engine, row(DAY, 150))
    await save(engine)

    assert await saved_figures(engine, target_id) == {
        DAY - timedelta(days=1): (300, 30),
        DAY: (150, 15),
    }
