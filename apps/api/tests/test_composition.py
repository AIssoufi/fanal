"""Tests of what the API and the command line build from the settings: the Simulator, the
delivery of the e-mails, the alarm of the dispatcher, the heartbeat of the reset of the demo, the
callers of the `/internal` routes and the storage of the media."""

import uuid
from pathlib import Path
from typing import Any

import pytest

from fanal.adapters.alarm.cloud_tasks import CloudTasksAlarm
from fanal.adapters.alarm.silent import SilentAlarm
from fanal.adapters.clock import SystemClock
from fanal.adapters.email.demo_filter import DemoAddressFilter
from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.adapters.heartbeat.better_stack import BetterStackHeartbeat
from fanal.adapters.heartbeat.silent import SilentHeartbeat
from fanal.adapters.oauth.google import GoogleOpenIdAccounts
from fanal.adapters.security.internal_callers import SchedulerTokens
from fanal.adapters.storage.local import LocalMediaFiles
from fanal.adapters.storage.r2 import R2MediaStorage
from fanal.application.publishing.ports import PublishError, PublishRequest
from fanal.composition import (
    demo_heartbeat_of,
    dispatch_alarm_of,
    dispatch_url_of,
    email_sender_of,
    google_accounts_of,
    internal_callers_of,
    media_files_of,
    media_storage_of,
    scheduler_tokens_of,
    simulator_of,
)
from fanal.domain.social_accounts import Network
from fanal.settings import Settings
from tests.adapters.security.scheduler_keys import AUDIENCE, NOW, SERVICE_ACCOUNT
from tests.adapters.security.scheduler_keys import INTERNAL_SECRET as SECRET

pytestmark = pytest.mark.anyio


def settings_with(**values: Any) -> Settings:
    """Return the settings of the defaults, without the `.env` file, with some values."""
    return Settings(_env_file=None, **values)


REQUEST = PublishRequest(
    idempotency_key=uuid.UUID("5f0c8f1e-2b7a-4d3c-9e1f-0a1b2c3d4e5f"),
    network=Network.X,
    handle="@maisonlumen",
    body="Nos suspensions arrivent jeudi.",
    thread=(),
    media=(),
)
"""A post to publish on X."""


async def test_builds_the_simulator_of_the_settings() -> None:
    published = await simulator_of(settings_with()).publish(REQUEST)
    refusing = simulator_of(settings_with(simulator_failure_rate=1.0))

    assert published.external_id.startswith("sim-x-")
    with pytest.raises(PublishError):
        await refusing.publish(REQUEST)


def test_writes_the_e_mails_in_the_logs_without_a_key_of_resend() -> None:
    assert isinstance(email_sender_of(settings_with()), LoggingEmailSender)
    assert isinstance(email_sender_of(settings_with(resend_api_key=" ")), LoggingEmailSender)


def test_sends_through_resend_away_from_the_demo_with_a_key() -> None:
    assert isinstance(
        email_sender_of(settings_with(resend_api_key="re_test_key")), DemoAddressFilter
    )


QUEUE = "projects/fanal-demo/locations/europe-west1/queues/fanal-dispatch"
"""Queue of Cloud Tasks of production."""


def test_wakes_nothing_without_a_queue_of_cloud_tasks() -> None:
    clock = SystemClock()
    scheduler = {"scheduler_audience": AUDIENCE, "scheduler_service_account": SERVICE_ACCOUNT}

    assert isinstance(dispatch_alarm_of(settings=settings_with(), clock=clock), SilentAlarm)
    assert isinstance(
        dispatch_alarm_of(settings=settings_with(**scheduler), clock=clock), SilentAlarm
    )


async def test_signals_the_reset_of_the_demo_only_with_an_address() -> None:
    silent = demo_heartbeat_of(settings_with())
    watched = demo_heartbeat_of(
        settings_with(demo_reset_heartbeat_url="https://uptime.example.com/heartbeat/test")
    )

    await silent.beat()

    assert isinstance(silent, SilentHeartbeat)
    assert isinstance(watched, BetterStackHeartbeat)


RUN_APP_DISPATCH_URL = "https://fanal-api-973626744826.europe-west1.run.app/internal/dispatch"
"""Address of the dispatcher on the Cloud Run service."""


@pytest.mark.parametrize(
    ("dispatch_url", "expected"),
    [(None, f"{AUDIENCE}/internal/dispatch"), (RUN_APP_DISPATCH_URL, RUN_APP_DISPATCH_URL)],
    ids=["address of the audience", "address of the settings"],
)
def test_wakes_through_cloud_tasks_with_a_queue(dispatch_url: str | None, expected: str) -> None:
    settings = settings_with(
        cloud_tasks_queue=QUEUE,
        dispatch_url=dispatch_url,
        scheduler_audience=AUDIENCE,
        scheduler_service_account=SERVICE_ACCOUNT,
    )

    alarm = dispatch_alarm_of(settings=settings, clock=SystemClock())

    assert isinstance(alarm, CloudTasksAlarm)
    assert alarm.dispatch_url == expected


@pytest.mark.parametrize(
    "audience", ["https://api.fanal.issoufi.fr", "https://api.fanal.issoufi.fr/"]
)
def test_calls_the_dispatcher_on_the_address_of_the_audience(audience: str) -> None:
    assert dispatch_url_of(audience) == "https://api.fanal.issoufi.fr/internal/dispatch"


def test_checks_cloud_scheduler_once_both_settings_are_set() -> None:
    assert scheduler_tokens_of(settings_with()) is None
    assert isinstance(
        scheduler_tokens_of(
            settings_with(scheduler_audience=AUDIENCE, scheduler_service_account=SERVICE_ACCOUNT)
        ),
        SchedulerTokens,
    )


async def test_accepts_the_secret_of_the_settings_only() -> None:
    callers = internal_callers_of(settings_with(internal_secret=SECRET))

    assert await callers.accepts(SECRET, now=NOW)
    assert not await callers.accepts(SECRET[:-1], now=NOW)


async def test_accepts_nobody_without_settings() -> None:
    callers = internal_callers_of(settings_with())

    assert not await callers.accepts(SECRET, now=NOW)
    assert not await callers.accepts("", now=NOW)


R2_SETTINGS = {
    "r2_endpoint": "https://account.r2.cloudflarestorage.com",
    "r2_bucket": "fanal-media",
    "r2_access_key_id": "test-key-id",
    "r2_secret_access_key": "test-secret-key",
    "r2_public_url": "https://media.fanal.issoufi.fr",
}
"""Settings of R2, with values made up for the tests."""


def test_keeps_the_media_on_the_disk_without_r2() -> None:
    assert media_storage_of(settings_with()) is None


def test_stores_the_media_on_r2_with_its_settings() -> None:
    storage = media_storage_of(settings_with(**R2_SETTINGS))

    assert isinstance(storage, R2MediaStorage)
    assert storage.public_url("a/b.jpg") == "https://media.fanal.issoufi.fr/a/b.jpg"
    target = storage.upload_target(key="a/b.jpg", mime_type="image/jpeg", size=1, now=NOW)
    assert target.url.startswith("https://account.r2.cloudflarestorage.com/fanal-media/a/b.jpg?")
    assert "test-key-id" in target.url
    assert "test-secret-key" not in target.url


def test_deletes_the_media_where_they_are_kept(tmp_path: Path) -> None:
    on_disk = media_files_of(settings_with(media_folder=tmp_path))

    assert isinstance(on_disk, LocalMediaFiles)
    assert on_disk.folder == tmp_path
    assert isinstance(media_files_of(settings_with(**R2_SETTINGS)), R2MediaStorage)


GOOGLE_CLIENT_SECRET = "client-secret-of-the-tests"  # noqa: S105 (secret of the tests)
"""Secret of the OAuth client of Google of the tests."""


def test_keeps_the_sign_in_with_google_off_without_its_client() -> None:
    assert google_accounts_of(settings_with()) is None


def test_signs_in_with_google_through_its_client() -> None:
    google = google_accounts_of(
        settings_with(
            google_client_id="1234-fanal.apps.googleusercontent.com",
            google_client_secret=GOOGLE_CLIENT_SECRET,
        )
    )

    assert isinstance(google, GoogleOpenIdAccounts)
    url = google.authorization_url(
        redirect_uri="https://api.fanal.test/auth/google/callback",
        state="state",
        nonce="nonce",
        code_challenge="challenge",
    )
    assert "client_id=1234-fanal.apps.googleusercontent.com" in url
    assert GOOGLE_CLIENT_SECRET not in url
