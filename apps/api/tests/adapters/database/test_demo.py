"""Tests of the demo workspace in Postgres: the seed, run on an async session, replaces it in
the transaction of the caller."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime

import pytest
from sqlalchemy import Engine, func, select
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine

from fanal.adapters.database.demo.seed import DEMO_WORKSPACE_ID
from fanal.adapters.database.models import Membership, Post, Workspace
from fanal.adapters.database.repositories.demo import SqlDemoWorkspace
from fanal.application.demo.ports import DemoSummary

pytestmark = [pytest.mark.database, pytest.mark.anyio]

NIGHT = datetime(2026, 12, 5, 2, 0, tzinfo=UTC)
"""Time of the nightly reset of the tests."""


@pytest.fixture
async def engine(migrated_engine: Engine) -> AsyncIterator[AsyncEngine]:
    """Async engine on the migrated database."""
    async_engine = create_async_engine(migrated_engine.url.render_as_string(hide_password=False))
    yield async_engine
    await async_engine.dispose()


async def count_rows(session: AsyncSession, model: type[Membership] | type[Post]) -> int:
    """Return the number of rows of a table in the demo workspace."""
    query = select(func.count()).select_from(model).where(model.workspace_id == DEMO_WORKSPACE_ID)
    return await session.scalar(query) or 0


async def test_replaces_the_demo_in_the_transaction_of_the_caller(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        demo = SqlDemoWorkspace(session)

        first = await demo.replace(now=NIGHT)
        second = await demo.replace(now=NIGHT)

        assert (
            first
            == second
            == DemoSummary(workspace_id=DEMO_WORKSPACE_ID, members=4, accounts=5, posts=30)
        )
        assert await count_rows(session, Membership) == 4
        assert await count_rows(session, Post) == 30
        await session.rollback()

    async with AsyncSession(engine) as session:
        assert await session.get(Workspace, DEMO_WORKSPACE_ID) is None


async def test_refuses_a_time_without_a_time_zone(engine: AsyncEngine) -> None:
    async with AsyncSession(engine) as session:
        with pytest.raises(ValueError, match="time zone"):
            await SqlDemoWorkspace(session).replace(now=datetime(2026, 12, 5, 2, 0))
        await session.rollback()
