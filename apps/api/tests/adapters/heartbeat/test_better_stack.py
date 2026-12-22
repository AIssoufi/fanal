"""Tests of the heartbeat of Better Stack, on a fake transport: no request leaves."""

import logging
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
import sentry_sdk
from sentry_sdk.envelope import Envelope
from sentry_sdk.transport import Transport

from fanal.adapters.heartbeat import better_stack
from fanal.adapters.heartbeat.better_stack import REQUEST_TIMEOUT_SECONDS, BetterStackHeartbeat

pytestmark = pytest.mark.anyio

HIDDEN_PART = "a1b2c3-not-a-real-heartbeat"
"""Part of the address that nobody may read."""

HEARTBEAT_URL = f"https://uptime.betterstack.com/api/v1/heartbeat/{HIDDEN_PART}"
"""Address of the tests, in the format of Better Stack."""


class FakeBetterStack:
    """Better Stack, which records the requests and answers a status, or raises an error."""

    def __init__(self, *, status: int = 200, error: Exception | None = None) -> None:
        self.requests: list[httpx.Request] = []
        self._status = status
        self._error = error

    def handle(self, request: httpx.Request) -> httpx.Response:
        """Record the request, then answer or fail."""
        self.requests.append(request)
        if self._error is not None:
            raise self._error
        return httpx.Response(self._status)


def heartbeat_on(network: FakeBetterStack, *, url: str = HEARTBEAT_URL) -> BetterStackHeartbeat:
    """Return the heartbeat, whose requests go to the fake network."""
    return BetterStackHeartbeat(url=url, transport=httpx.MockTransport(network.handle))


async def test_requests_the_address_once(caplog: pytest.LogCaptureFixture) -> None:
    network = FakeBetterStack()

    with caplog.at_level(logging.WARNING):
        await heartbeat_on(network).beat()

    assert [(request.method, str(request.url)) for request in network.requests] == [
        ("GET", HEARTBEAT_URL)
    ]
    assert caplog.records == []


async def test_never_waits_long_for_the_answer() -> None:
    network = FakeBetterStack()

    await heartbeat_on(network).beat()

    timeouts = network.requests[0].extensions["timeout"]
    assert timeouts == dict.fromkeys(("connect", "read", "write", "pool"), REQUEST_TIMEOUT_SECONDS)


@pytest.mark.parametrize(
    "error",
    [
        httpx.ConnectError(f"cannot reach {HEARTBEAT_URL}"),
        httpx.ReadTimeout(f"no answer of {HEARTBEAT_URL}"),
        httpx.InvalidURL(f"invalid address {HEARTBEAT_URL}"),
    ],
    ids=["unreachable", "too slow", "invalid"],
)
async def test_logs_an_error_of_the_network_without_the_address(
    caplog: pytest.LogCaptureFixture, error: Exception
) -> None:
    with caplog.at_level(logging.WARNING):
        await heartbeat_on(FakeBetterStack(error=error)).beat()

    [record] = caplog.records
    assert record.name == better_stack.__name__
    assert record.levelno == logging.ERROR
    assert type(error).__name__ in record.message
    assert record.exc_info is None
    assert HIDDEN_PART not in caplog.text


@pytest.mark.parametrize("status", [302, 404, 429, 500])
async def test_logs_a_refusal_without_the_address(
    caplog: pytest.LogCaptureFixture, status: int
) -> None:
    with caplog.at_level(logging.WARNING):
        await heartbeat_on(FakeBetterStack(status=status)).beat()

    [record] = caplog.records
    assert record.levelno == logging.ERROR
    assert str(status) in record.message
    assert HIDDEN_PART not in caplog.text


@pytest.mark.parametrize("url", ["https://", "https://[", "https://exa mple/\x00"])
async def test_never_raises_on_an_address_that_cannot_be_requested(url: str) -> None:
    heartbeat = BetterStackHeartbeat(url=url)

    await heartbeat.beat()


class RecordingTransport(Transport):
    """Transport of Sentry that keeps what would be sent."""

    def __init__(self) -> None:
        super().__init__()
        self.events: list[Any] = []

    def capture_envelope(self, envelope: Envelope) -> None:
        """Keep the event of the envelope."""
        self.events.append(envelope.get_event())


@pytest.fixture
def sentry() -> Iterator[RecordingTransport]:
    """The real Sentry SDK with its default integrations, whose events stay in the test."""
    transport = RecordingTransport()
    with sentry_sdk.isolation_scope():
        sentry_sdk.init(dsn="https://public-key@o1.ingest.sentry.io/1", transport=transport)
        yield transport
        sentry_sdk.get_client().close()
        sentry_sdk.get_global_scope().set_client(None)


async def test_keeps_the_address_out_of_sentry(sentry: RecordingTransport) -> None:
    async with httpx.AsyncClient(
        transport=httpx.MockTransport(FakeBetterStack().handle)
    ) as other_client:
        await other_client.get("https://example.com/another-request")

    await heartbeat_on(FakeBetterStack(status=500)).beat()
    sentry_sdk.capture_exception(RuntimeError("An error that comes later."))

    [event] = sentry.events
    assert "another-request" in str(event), "Sentry notes the addresses of httpx"
    assert HIDDEN_PART not in str(event)
