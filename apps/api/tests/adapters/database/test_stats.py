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
from fanal.adapters.database.repositories.stats import SqlStats, SqlStatsReader
from fanal.application.stats.ports import DailyStats, Publication, PublishedTarget
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.stats import DailyFigures, TargetDay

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
    title: str | None = None,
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
        post = Post(
            workspace_id=workspace_id, title=title, body="Arrivage", status=PostStatus.PUBLISHED
        )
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


def figures_of(target_id: uuid.UUID, workspace_id: uuid.UUID, day: date, value: int) -> DailyStats:
    """Return figures of a target on a day: `value` impressions, a tenth of them interactions."""
    return DailyStats(
        target_id=target_id,
        workspace_id=workspace_id,
        day=day,
        figures=DailyFigures(impressions=value, interactions=value // 10),
    )


async def test_reads_the_networks_of_the_accounts_still_connected(
    engine: AsyncEngine, workspaces: Workspaces
) -> None:
    async with AsyncSession(engine) as session:
        account = await session.scalar(
            select(SocialAccount).where(
                SocialAccount.workspace_id == workspaces.lumen,
                SocialAccount.network == Network.TIKTOK,
            )
        )
        assert account is not None
        account.status = AccountStatus.DISCONNECTED
        expired = await session.scalar(
            select(SocialAccount).where(
                SocialAccount.workspace_id == workspaces.lumen,
                SocialAccount.network == Network.X,
            )
        )
        assert expired is not None
        expired.status = AccountStatus.EXPIRED
        await session.commit()

    async with AsyncSession(engine) as session:
        networks = await SqlStatsReader(session).list_account_networks(workspaces.lumen)

    assert sorted(networks) == sorted(set(Network) - {Network.TIKTOK})


async def test_reads_the_figures_of_a_workspace_between_two_days(
    engine: AsyncEngine, workspaces: Workspaces
) -> None:
    published = datetime(2026, 11, 1, tzinfo=UTC)
    ours = await add_target(
        engine, workspace_id=workspaces.lumen, network=Network.LINKEDIN, published_at=published
    )
    theirs = await add_target(engine, workspace_id=workspaces.morel, published_at=published)
    await save(
        engine,
        *(figures_of(ours, workspaces.lumen, date(2026, 11, day), day) for day in (1, 2, 3, 4)),
        figures_of(theirs, workspaces.morel, date(2026, 11, 2), 500),
    )

    async with AsyncSession(engine) as session:
        target_days = await SqlStatsReader(session).list_target_days(
            workspace_id=workspaces.lumen, start=date(2026, 11, 2), end=date(2026, 11, 3)
        )

    assert sorted(target_days, key=lambda target_day: target_day.day) == [
        TargetDay(
            target_id=ours,
            network=Network.LINKEDIN,
            day=date(2026, 11, day),
            figures=DailyFigures(day, 0),
        )
        for day in (2, 3)
    ]


async def test_reads_the_posts_published_in_a_workspace_between_two_times(
    engine: AsyncEngine, workspaces: Workspaces
) -> None:
    start, end = datetime(2026, 11, 3, tzinfo=UTC), datetime(2026, 12, 3, tzinfo=UTC)
    first = await add_target(
        engine, workspace_id=workspaces.lumen, published_at=start, title="Coulisses"
    )
    await add_target(engine, workspace_id=workspaces.lumen, published_at=end)
    await add_target(
        engine, workspace_id=workspaces.lumen, published_at=start - timedelta(microseconds=1)
    )
    await add_target(
        engine,
        workspace_id=workspaces.lumen,
        published_at=start,
        status=TargetStatus.FAILED,
        external_id=None,
    )
    await add_target(engine, workspace_id=workspaces.morel, published_at=start)

    async with AsyncSession(engine) as session:
        reader = SqlStatsReader(session)
        published = await reader.list_publications(
            workspace_id=workspaces.lumen, since=start, until=end
        )
        found = await reader.find_publications(workspace_id=workspaces.lumen, target_ids=[first])

    assert [publication.target_id for publication in published] == [first]
    publication = published[0]
    assert publication == Publication(
        target_id=first,
        post_id=publication.post_id,
        network=Network.FACEBOOK,
        published_at=start,
        title="Coulisses",
        body="Arrivage",
    )
    assert found == [publication]


async def test_finds_only_the_published_posts_of_the_workspace(
    engine: AsyncEngine, workspaces: Workspaces
) -> None:
    theirs = await add_target(
        engine, workspace_id=workspaces.morel, published_at=datetime(2026, 11, 3, tzinfo=UTC)
    )
    pending = await add_target(
        engine,
        workspace_id=workspaces.lumen,
        published_at=None,
        status=TargetStatus.PENDING,
        external_id=None,
    )
    undated = await add_target(engine, workspace_id=workspaces.lumen, published_at=None)

    async with AsyncSession(engine) as session:
        reader = SqlStatsReader(session)
        found = await reader.find_publications(
            workspace_id=workspaces.lumen, target_ids=[theirs, pending, undated]
        )
        nothing = await reader.find_publications(workspace_id=workspaces.lumen, target_ids=[])

    assert (found, nothing) == ([], [])
