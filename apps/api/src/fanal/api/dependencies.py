"""Dependencies shared by the routers: what the application holds, and the database session of
a request."""

from collections.abc import AsyncIterator, Mapping
from dataclasses import dataclass, field
from http import HTTPStatus
from typing import Annotated

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from fanal.adapters.alarm.silent import SilentAlarm
from fanal.adapters.database.due_times import take_committed_due_times
from fanal.adapters.heartbeat.silent import SilentHeartbeat
from fanal.adapters.security.internal_callers import InternalCallers
from fanal.adapters.storage.local import LocalMediaFiles
from fanal.api.problems import ProblemError
from fanal.application.accounts.ports import TokenCipher
from fanal.application.auth.ports import AccessTokens, Clock, GoogleAccounts, PasswordHasher
from fanal.application.demo.ports import Heartbeat
from fanal.application.emails.ports import EmailSender
from fanal.application.jobs.ports import DispatchAlarm
from fanal.application.media.ports import MediaStorage
from fanal.application.publishing.ports import Publisher
from fanal.application.stats.ports import StatsSource
from fanal.domain.attempts import ATTEMPT_LIMITS, AttemptKind, AttemptLimit


@dataclass(frozen=True)
class AppResources:
    """What the application builds once at start and lends to each request."""

    database_sessions: async_sessionmaker[AsyncSession] | None
    """Factory of the database sessions; none without `DATABASE_URL`."""
    passwords: PasswordHasher
    access_tokens: AccessTokens
    clock: Clock
    media_files: LocalMediaFiles
    """Files of the media on the disk, where they live without `media_storage`."""
    internal_callers: InternalCallers
    """Check of the callers of the `/internal` routes."""
    publisher: Publisher
    """Connector of the networks that the dispatcher publishes through."""
    stats_source: StatsSource
    """Connector of the networks that gives the daily figures of their posts."""
    email_sender: EmailSender
    """Delivers the e-mails of the queue: Resend with `RESEND_API_KEY`, the logs without it."""
    web_app_url: str
    """Address of the web app, where the links of the e-mails lead, without a trailing slash."""
    token_cipher: TokenCipher
    """Encryption of the tokens of the social networks."""
    oauth_secret: str
    """Secret from which the Simulator derives the key of its authorization codes, and the
    sign-in with Google the key of its cookie."""
    attempt_limits: Mapping[AttemptKind, AttemptLimit] = field(
        default_factory=lambda: ATTEMPT_LIMITS
    )
    """Limit of each kind of attempt, with the sign-ups per hour of the settings."""
    dispatch_alarm: DispatchAlarm = field(default_factory=SilentAlarm)
    """Wakes the dispatcher at the time of the jobs that a request commits: Cloud Tasks in
    production, nothing elsewhere."""
    demo_heartbeat: Heartbeat = field(default_factory=SilentHeartbeat)
    """Signals each reset of the demo that succeeds: Better Stack in production, nothing
    elsewhere."""
    media_storage: MediaStorage | None = None
    """Storage of the media files online, R2 once its settings are set; none on a developer's
    machine, in the tests and in the CI, where `media_files` keeps them."""
    google_accounts: GoogleAccounts | None = None
    """Sign-in with Google, once its OAuth client is set; none otherwise."""


def get_resources(request: Request) -> AppResources:
    """Return the resources that `create_app` stored on the application."""
    resources = request.app.state.resources
    if not isinstance(resources, AppResources):
        raise TypeError("The application holds no resources: build it with create_app().")
    return resources


Resources = Annotated[AppResources, Depends(get_resources)]
"""Resources of the application, for a route or a dependency."""


async def get_database_session(resources: Resources) -> AsyncIterator[AsyncSession]:
    """Open a database session for the request, closed once its route returns, before the
    answer leaves: Cloud Run gives a request its CPU only until then.

    What the use case did not commit is rolled back. The jobs that it committed get their
    wake-ups of the dispatcher, even when the route fails afterwards.

    Raises:
        ProblemError: 503 when the API has no database.
    """
    if resources.database_sessions is None:
        raise ProblemError(
            status=HTTPStatus.SERVICE_UNAVAILABLE,
            code="database-unavailable",
            title="Database unavailable",
            detail="The API has no database: set DATABASE_URL.",
        )
    async with resources.database_sessions() as session:
        try:
            yield session
        finally:
            await resources.dispatch_alarm.wake_at(take_committed_due_times(session))


DatabaseSession = Annotated[AsyncSession, Depends(get_database_session, scope="function")]
"""Database session of the request."""
