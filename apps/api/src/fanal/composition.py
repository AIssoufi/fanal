"""What the API and the command line build alike from the settings: the Simulator, and the
check of the callers of the `/internal` routes."""

from datetime import timedelta

from fanal.adapters.publishers.simulator import SimulatorPublisher
from fanal.adapters.security.internal_callers import (
    GoogleSigningKeys,
    InternalCallers,
    SchedulerTokens,
)
from fanal.settings import Settings


def simulator_of(settings: Settings) -> SimulatorPublisher:
    """Return the Simulator with the latency and the share of refusals of the settings."""
    return SimulatorPublisher(
        latency=timedelta(milliseconds=settings.simulator_latency_ms),
        failure_rate=settings.simulator_failure_rate,
    )


def scheduler_tokens_of(settings: Settings) -> SchedulerTokens | None:
    """Return the check of the tokens of Cloud Scheduler, or none until `SCHEDULER_AUDIENCE` and
    `SCHEDULER_SERVICE_ACCOUNT` are set."""
    audience = settings.scheduler_audience
    service_account = settings.scheduler_service_account
    if audience is None or service_account is None:
        return None
    return SchedulerTokens(
        audience=audience, service_account=service_account, keys=GoogleSigningKeys()
    )


def internal_callers_of(settings: Settings) -> InternalCallers:
    """Return the check of the callers of the `/internal` routes: the shared secret of
    `INTERNAL_SECRET`, the tokens of Cloud Scheduler, or no caller at all without either."""
    secret = settings.internal_secret
    return InternalCallers(
        secret=secret.get_secret_value() if secret is not None else None,
        scheduler=scheduler_tokens_of(settings),
    )
