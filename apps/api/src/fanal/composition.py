"""What the API and the command line build alike from the settings: the Simulator, the
delivery of the e-mails, the alarm of the dispatcher, the heartbeat of the reset of the demo, the
check of the callers of the `/internal` routes, the storage of the media, and the sign-in with
Google."""

import secrets
from datetime import timedelta

from fanal.adapters.alarm.cloud_tasks import CloudTasksAlarm
from fanal.adapters.alarm.silent import SilentAlarm
from fanal.adapters.email.demo_filter import DemoAddressFilter
from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.adapters.email.resend_sender import ResendEmailSender
from fanal.adapters.heartbeat.better_stack import BetterStackHeartbeat
from fanal.adapters.heartbeat.silent import SilentHeartbeat
from fanal.adapters.oauth.google import GoogleOpenIdAccounts
from fanal.adapters.publishers.simulator import SimulatorPublisher
from fanal.adapters.security.google_keys import GoogleSigningKeys
from fanal.adapters.security.internal_callers import InternalCallers, SchedulerTokens
from fanal.adapters.storage.local import LocalMediaFiles
from fanal.adapters.storage.presigned_urls import AccessKeys
from fanal.adapters.storage.r2 import R2MediaStorage
from fanal.application.auth.ports import Clock
from fanal.application.demo.ports import Heartbeat
from fanal.application.emails.ports import EmailSender
from fanal.application.jobs.ports import DispatchAlarm
from fanal.application.media.ports import MediaFiles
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


def demo_heartbeat_of(settings: Settings) -> Heartbeat:
    """Return the heartbeat of the reset of the demo: that of Better Stack once
    `DEMO_RESET_HEARTBEAT_URL` is set, nothing without it."""
    url = settings.demo_reset_heartbeat_url
    if url is None:
        return SilentHeartbeat()
    return BetterStackHeartbeat(url=url.get_secret_value())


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


def media_storage_of(settings: Settings) -> R2MediaStorage | None:
    """Return the storage of the media on R2 once its five `R2_` settings are set, or none: the
    API then keeps the files on its disk, under `MEDIA_FOLDER`."""
    endpoint = settings.r2_endpoint
    bucket = settings.r2_bucket
    key_id = settings.r2_access_key_id
    secret = settings.r2_secret_access_key
    public_url = settings.r2_public_url
    # The settings take the five together (`Settings.check_r2`).
    if endpoint is None or bucket is None or key_id is None or secret is None or public_url is None:
        return None
    return R2MediaStorage(
        endpoint=endpoint,
        bucket=bucket,
        keys=AccessKeys(key_id=key_id, secret=secret.get_secret_value()),
        public_url=public_url,
    )


LOCAL_SECRET_BYTES = 32
"""Size of the secret drawn for the files of the disk outside of the API."""


def media_files_of(settings: Settings) -> MediaFiles:
    """Return the files of the media, for the command line to delete them: on R2 with its
    settings, on the disk without them. No upload address is signed there, so the secret of the
    files of the disk is drawn at random."""
    storage = media_storage_of(settings)
    if storage is not None:
        return storage
    return LocalMediaFiles(
        folder=settings.media_folder, secret=secrets.token_hex(LOCAL_SECRET_BYTES)
    )


def google_accounts_of(settings: Settings) -> GoogleOpenIdAccounts | None:
    """Return the sign-in with Google once its OAuth client is set, or none: "Continuer avec
    Google" then tells that it is off."""
    client_id = settings.google_client_id
    client_secret = settings.google_client_secret
    # The settings take the two together (`Settings.check_google`).
    if client_id is None or client_secret is None:
        return None
    return GoogleOpenIdAccounts(
        client_id=client_id,
        client_secret=client_secret.get_secret_value(),
        keys=GoogleSigningKeys(),
    )
