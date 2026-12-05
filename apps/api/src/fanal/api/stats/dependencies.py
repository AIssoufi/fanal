"""Dependencies of the route of the statistics: the services of its use case."""

from typing import Annotated

from fastapi import Depends

from fanal.adapters.database.repositories.accounts import SqlAccountRepository
from fanal.adapters.database.repositories.stats import SqlStatsReader
from fanal.api.dependencies import DatabaseSession, Resources
from fanal.application.stats.ports import StatsReadServices


def get_stats_read_services(session: DatabaseSession, resources: Resources) -> StatsReadServices:
    """Return the dependencies of the use case, on the database session of the request."""
    return StatsReadServices(
        stats=SqlStatsReader(session), members=SqlAccountRepository(session), clock=resources.clock
    )


Services = Annotated[StatsReadServices, Depends(get_stats_read_services)]
"""Dependencies of the reading of the statistics."""
