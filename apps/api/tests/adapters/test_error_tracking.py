"""Tests of the error tracking with Sentry."""

import logging
from typing import Any

import pytest
import sentry_sdk

from fanal.adapters import error_tracking
from fanal.adapters.error_tracking import start_error_tracking

DSN = "https://public-key@o1.ingest.sentry.io/1"
"""A DSN in the format of Sentry, which points to no real project."""


@pytest.fixture
def init_calls(monkeypatch: pytest.MonkeyPatch) -> list[dict[str, Any]]:
    """Options of each call of `sentry_sdk.init`, which then starts nothing."""
    calls: list[dict[str, Any]] = []
    monkeypatch.setattr(sentry_sdk, "init", lambda **options: calls.append(options))
    return calls


@pytest.mark.parametrize("dsn", [None, "", "   "])
def test_starts_nothing_without_a_dsn(init_calls: list[dict[str, Any]], dsn: str | None) -> None:
    assert start_error_tracking(dsn=dsn, environment="development", version="0.1.0") is False
    assert init_calls == []


def test_starts_sentry_with_the_environment_and_the_release(
    init_calls: list[dict[str, Any]],
) -> None:
    started = start_error_tracking(dsn=f"  {DSN} ", environment="production", version="1.2.3")

    assert started is True
    assert init_calls == [{"dsn": DSN, "environment": "production", "release": "fanal-api@1.2.3"}]


@pytest.mark.parametrize("dsn", ["not-a-dsn", "https://o1.ingest.sentry.io/1"])
def test_runs_without_sentry_when_the_dsn_is_invalid(
    caplog: pytest.LogCaptureFixture, dsn: str
) -> None:
    with caplog.at_level(logging.WARNING, logger=error_tracking.__name__):
        started = start_error_tracking(dsn=dsn, environment="production", version="0.1.0")

    assert started is False
    assert sentry_sdk.is_initialized() is False
    assert "SENTRY_DSN is not a valid Sentry DSN" in caplog.text
