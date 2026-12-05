"""The demo workspace in Postgres, written again by the seed of the catalog."""

from datetime import datetime

from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.demo.seed import seed_demo
from fanal.application.demo.ports import DemoSummary


class SqlDemoWorkspace:
    """Replaces the demo workspace with the seed, on the session of the request."""

    def __init__(self, session: AsyncSession) -> None:
        self._session = session

    async def replace(self, *, now: datetime) -> DemoSummary:
        """Run the seed in the transaction of the session, which the caller commits.

        The seed writes with the synchronous API of SQLAlchemy, which the session lends it.
        """
        summary = await self._session.run_sync(lambda session: seed_demo(session, now=now))
        return DemoSummary(
            workspace_id=summary.workspace_id,
            members=summary.members,
            accounts=summary.accounts,
            posts=summary.posts,
        )
