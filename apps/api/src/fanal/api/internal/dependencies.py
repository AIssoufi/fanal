"""Dependencies of the `/internal` routes: the check of their caller, and the services of the
dispatcher, of the collection of the statistics and of the reset of the demo."""

from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from fanal.adapters.database.repositories.accounts import SqlEmailAccounts
from fanal.adapters.database.repositories.demo import SqlDemoWorkspace
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.database.repositories.publishing import SqlPublishing
from fanal.adapters.database.repositories.stats import SqlStats
from fanal.adapters.security.internal_callers import SchedulerKeysUnavailableError
from fanal.api.dependencies import DatabaseSession, Resources
from fanal.api.internal.errors import caller_refused, keys_unavailable
from fanal.application.demo.ports import DemoServices
from fanal.application.jobs.services import DispatchServices
from fanal.application.stats.ports import StatsServices

internal_bearer = HTTPBearer(auto_error=False)
"""Reads the token of `Authorization: Bearer`; a request without one gets the problem of the API
rather than the 403 of FastAPI."""


async def require_internal_caller(
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(internal_bearer)],
    resources: Resources,
) -> None:
    """Let through Cloud Scheduler and, on a developer's machine, the holder of the secret.

    Raises:
        ProblemError: 401 when the token is missing, or neither the secret nor a valid token of
            Cloud Scheduler; 503 when the keys of Google cannot be fetched to check it.
    """
    if credentials is None:
        raise caller_refused()
    try:
        is_allowed = await resources.internal_callers.accepts(
            credentials.credentials, now=resources.clock.now()
        )
    except SchedulerKeysUnavailableError as error:
        raise keys_unavailable() from error
    if not is_allowed:
        raise caller_refused()


def get_dispatch_services(session: DatabaseSession, resources: Resources) -> DispatchServices:
    """Return the dependencies of the dispatcher, on the database session of the request: each
    job commits its own transaction."""
    return DispatchServices(
        jobs=SqlJobs(session),
        publishing=SqlPublishing(session),
        publisher=resources.publisher,
        sender=resources.email_sender,
        accounts=SqlEmailAccounts(session),
        media_files=resources.media_storage or resources.media_files,
        clock=resources.clock,
        unit_of_work=session,
        web_app_url=resources.web_app_url,
    )


Services = Annotated[DispatchServices, Depends(get_dispatch_services)]
"""Dependencies of the dispatcher."""


def get_stats_services(session: DatabaseSession, resources: Resources) -> StatsServices:
    """Return the dependencies of the collection of the statistics, on the database session of
    the request."""
    return StatsServices(
        stats=SqlStats(session),
        source=resources.stats_source,
        clock=resources.clock,
        unit_of_work=session,
    )


StatsDependencies = Annotated[StatsServices, Depends(get_stats_services)]
"""Dependencies of the collection of the statistics."""


def get_demo_services(session: DatabaseSession, resources: Resources) -> DemoServices:
    """Return the dependencies of the reset of the demo, on the database session of the
    request."""
    return DemoServices(
        demo=SqlDemoWorkspace(session),
        clock=resources.clock,
        unit_of_work=session,
        heartbeat=resources.demo_heartbeat,
    )


DemoDependencies = Annotated[DemoServices, Depends(get_demo_services)]
"""Dependencies of the reset of the demo."""
