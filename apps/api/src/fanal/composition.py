"""What the API and the command line build alike from the settings: the Simulator, the
delivery of the e-mails, the alarm of the dispatcher, and the check of the callers of the
`/internal` routes."""

from datetime import timedelta

from fanal.adapters.alarm.cloud_tasks import CloudTasksAlarm
from fanal.adapters.alarm.silent import SilentAlarm
from fanal.adapters.email.demo_filter import DemoAddressFilter
from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.adapters.email.resend_sender import ResendEmailSender
from fanal.adapters.publishers.simulator import SimulatorPublisher
from fanal.adapters.security.internal_callers import (
    GoogleSigningKeys,
    InternalCallers,
    SchedulerTokens,
)
from fanal.application.auth.ports import Clock
from fanal.application.emails.ports import EmailSender
from fanal.application.jobs.ports import DispatchAlarm
from fanal.settings import Settings


def simulator_of(settings: Settings) -> SimulatorPublisher:
    """Return the Simulator with the latency and the share of refusals of the settings."""
    return SimulatorPublisher(
        latency=timedelta(milliseconds=settings.simulator_latency_ms),
        failure_rate=settings.simulator_failure_rate,
    )


def email_sender_of(settings: Settings) -> EmailSender:
    """Return the delivery of the e-mails: Resend once `RESEND_API_KEY` is set, which leaves
    out the addresses of the demo; the logs without it, as on a developer's machine."""
    api_key = settings.resend_api_key
    if api_key is None:
        return LoggingEmailSender()
    return DemoAddressFilter(ResendEmailSender(api_key=api_key.get_secret_value()))


DISPATCH_ROUTE = "/internal/dispatch"
"""Route of the dispatcher, which the tasks of Cloud Tasks call."""


def dispatch_url_of(audience: str) -> str:
    """Return the address of the dispatcher on the API whose address is `audience`, with or
    without a trailing slash."""
    return f"{audience.rstrip('/')}{DISPATCH_ROUTE}"


def dispatch_alarm_of(*, settings: Settings, clock: Clock) -> DispatchAlarm:
    """Return the alarm of the dispatcher: Cloud Tasks once `CLOUD_TASKS_QUEUE` is set, calling
    `DISPATCH_URL`, or the address of `SCHEDULER_AUDIENCE`, as `SCHEDULER_SERVICE_ACCOUNT`;
    nothing without it."""
    queue = settings.cloud_tasks_queue
    audience = settings.scheduler_audience
    service_account = settings.scheduler_service_account
    if queue is None or audience is None or service_account is None:
        return SilentAlarm()
    return CloudTasksAlarm(
        queue=queue,
        dispatch_url=settings.dispatch_url or dispatch_url_of(audience),
        service_account=service_account,
        audience=audience,
        clock=clock,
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
