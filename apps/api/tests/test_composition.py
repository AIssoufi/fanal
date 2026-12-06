"""Tests of what the API and the command line build from the settings: the Simulator, the
delivery of the e-mails and the callers of the `/internal` routes."""

import uuid
from typing import Any

import pytest

from fanal.adapters.email.demo_filter import DemoAddressFilter
from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.adapters.security.internal_callers import SchedulerTokens
from fanal.application.publishing.ports import PublishError, PublishRequest
from fanal.composition import (
    email_sender_of,
    internal_callers_of,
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
