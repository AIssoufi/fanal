"""Tests of the wake-ups set as tasks of Cloud Tasks, on a fake transport: no request leaves."""

import json
import logging
from collections.abc import Callable
from datetime import UTC, datetime, timedelta

import httpx
import pytest

from fanal.adapters.alarm.cloud_tasks import (
    CLOUD_TASKS_API_URL,
    METADATA_CREDENTIALS_URL,
    CloudTasksAlarm,
    task_body,
)
from tests.application.auth.fakes import FixedClock

pytestmark = pytest.mark.anyio

QUEUE = "projects/fanal-demo/locations/europe-west1/queues/fanal-dispatch"
"""Queue of the tests."""

DISPATCH_URL = "https://api.fanal.issoufi.fr/internal/dispatch"
"""Address that the tasks call."""

SERVICE_ACCOUNT = "fanal-scheduler@fanal-demo.iam.gserviceaccount.com"
"""Account whose token the tasks give."""

AUDIENCE = "https://api.fanal.issoufi.fr"
"""Audience of that token."""

NOW = datetime(2026, 12, 6, 14, 45, 58, tzinfo=UTC)
"""Time of the tests, some seconds before a whole minute."""

TOKEN_ANSWER = {"access_token": "ya29.token", "expires_in": 3599, "token_type": "Bearer"}
"""Answer of the metadata server."""

type Answer = Callable[[httpx.Request], httpx.Response]
"""Answer of the fake network to a request."""


class FakeGoogle:
    """Metadata server and Cloud Tasks, recording the requests they receive."""

    def __init__(
        self,
        *,
        token_answer: Answer | None = None,
        task_answer: Answer | None = None,
    ) -> None:
        self.requests: list[httpx.Request] = []
        self._token_answer = token_answer or (lambda _: httpx.Response(200, json=TOKEN_ANSWER))
        self._task_answer = task_answer or (lambda _: httpx.Response(200, json={}))

    def handle(self, request: httpx.Request) -> httpx.Response:
        """Answer as the metadata server or as Cloud Tasks."""
        self.requests.append(request)
        if str(request.url) == METADATA_CREDENTIALS_URL:
            return self._token_answer(request)
        return self._task_answer(request)

    @property
    def tasks(self) -> list[dict[str, object]]:
        """Bodies of the tasks created."""
        return [
            json.loads(request.content)["task"]
            for request in self.requests
            if request.method == "POST"
        ]

    @property
    def token_requests(self) -> int:
        """Requests made to the metadata server."""
        return sum(str(request.url) == METADATA_CREDENTIALS_URL for request in self.requests)


def alarm_on(google: FakeGoogle, clock: FixedClock | None = None) -> CloudTasksAlarm:
    """Return an alarm whose requests reach the fake Google."""
    return CloudTasksAlarm(
        queue=QUEUE,
        dispatch_url=DISPATCH_URL,
        service_account=SERVICE_ACCOUNT,
        audience=AUDIENCE,
        clock=clock or FixedClock(NOW),
        transport=httpx.MockTransport(google.handle),
    )


def test_writes_the_task_of_a_minute() -> None:
    body = task_body(
        queue=QUEUE,
        minute=datetime(2026, 12, 6, 14, 47, tzinfo=UTC),
        dispatch_url=DISPATCH_URL,
        service_account=SERVICE_ACCOUNT,
        audience=AUDIENCE,
    )

    assert body == {
        "task": {
            "name": f"{QUEUE}/tasks/dispatch-20261206T1447Z",
            "scheduleTime": "2026-12-06T14:47:00Z",
            "httpRequest": {
                "httpMethod": "POST",
                "url": DISPATCH_URL,
                "oidcToken": {"serviceAccountEmail": SERVICE_ACCOUNT, "audience": AUDIENCE},
            },
        }
    }


async def test_creates_one_task_per_minute_with_the_token_of_the_service() -> None:
    google = FakeGoogle()

    await alarm_on(google).wake_at(
        [
            datetime(2026, 12, 6, 14, 46, 30, tzinfo=UTC),
            datetime(2026, 12, 6, 14, 47, tzinfo=UTC),
            datetime(2026, 12, 6, 15, 0, tzinfo=UTC),
        ]
    )

    [token_request, *task_requests] = google.requests
    assert token_request.headers["Metadata-Flavor"] == "Google"
    assert [str(request.url) for request in task_requests] == [
        f"{CLOUD_TASKS_API_URL}/{QUEUE}/tasks",
        f"{CLOUD_TASKS_API_URL}/{QUEUE}/tasks",
    ]
    assert {request.headers["Authorization"] for request in task_requests} == {"Bearer ya29.token"}
    assert [task["scheduleTime"] for task in google.tasks] == [
        "2026-12-06T14:47:00Z",
        "2026-12-06T15:00:00Z",
    ]


async def test_sends_nothing_without_a_due_time() -> None:
    google = FakeGoogle()

    await alarm_on(google).wake_at([])

    assert google.requests == []


async def test_keeps_a_task_already_set_for_the_minute(caplog: pytest.LogCaptureFixture) -> None:
    google = FakeGoogle(task_answer=lambda _: httpx.Response(409, json={"error": "ALREADY_EXISTS"}))

    await alarm_on(google).wake_at([datetime(2026, 12, 6, 15, 0, tzinfo=UTC)])

    assert len(google.tasks) == 1
    assert caplog.records == []


@pytest.mark.parametrize("status_code", [400, 403, 404, 429, 500, 503])
async def test_logs_a_refused_task_and_sets_the_others(
    status_code: int, caplog: pytest.LogCaptureFixture
) -> None:
    def refuse_the_first(request: httpx.Request) -> httpx.Response:
        is_first = "T1447Z" in json.loads(request.content)["task"]["name"]
        return httpx.Response(status_code, text="denied") if is_first else httpx.Response(200)

    google = FakeGoogle(task_answer=refuse_the_first)

    await alarm_on(google).wake_at(
        [datetime(2026, 12, 6, 14, 47, tzinfo=UTC), datetime(2026, 12, 6, 15, 0, tzinfo=UTC)]
    )

    assert len(google.tasks) == 2
    [record] = caplog.records
    assert record.levelno == logging.ERROR
    assert record.getMessage() == "The dispatcher could not be woken at 2026-12-06 14:47:00+00:00."
    assert f"Cloud Tasks answered {status_code}: denied" in caplog.text


@pytest.mark.parametrize(
    "error",
    [
        httpx.ConnectError("Cloud Tasks is unreachable"),
        httpx.ReadTimeout("Cloud Tasks is slow"),
        httpx.InvalidURL("Invalid URL component 'path'"),
    ],
    ids=["unreachable", "timeout", "queue that makes no address"],
)
async def test_logs_an_error_of_the_request_without_raising(
    error: Exception, caplog: pytest.LogCaptureFixture
) -> None:
    def fail(_: httpx.Request) -> httpx.Response:
        raise error

    google = FakeGoogle(task_answer=fail)

    await alarm_on(google).wake_at([datetime(2026, 12, 6, 15, 0, tzinfo=UTC)])

    [record] = caplog.records
    assert record.levelno == logging.ERROR


@pytest.mark.parametrize(
    "answer",
    [
        httpx.Response(500, text="metadata down"),
        httpx.Response(404),
        httpx.Response(200, text="not json"),
        httpx.Response(200, json=["ya29.token"]),
        httpx.Response(200, json={"expires_in": 3599}),
        httpx.Response(200, json={"access_token": "", "expires_in": 3599}),
        httpx.Response(200, json={"access_token": 42, "expires_in": 3599}),
        httpx.Response(200, json={"access_token": "ya29.token"}),
        httpx.Response(200, json={"access_token": "ya29.token", "expires_in": 0}),
        httpx.Response(200, json={"access_token": "ya29.token", "expires_in": True}),
        httpx.Response(200, json={"access_token": "ya29.token", "expires_in": "3599"}),
    ],
)
async def test_sets_no_task_without_a_valid_token(
    answer: httpx.Response, caplog: pytest.LogCaptureFixture
) -> None:
    google = FakeGoogle(token_answer=lambda _: answer)

    await alarm_on(google).wake_at([datetime(2026, 12, 6, 15, 0, tzinfo=UTC)])

    assert google.tasks == []
    [record] = caplog.records
    assert record.levelno == logging.ERROR
    assert record.getMessage() == "No token to wake the dispatcher."


async def test_keeps_the_token_until_shortly_before_it_expires() -> None:
    google = FakeGoogle()
    clock = FixedClock(NOW)
    alarm = alarm_on(google, clock)
    due_time = [datetime(2026, 12, 8, tzinfo=UTC)]

    await alarm.wake_at(due_time)
    clock.advance(timedelta(minutes=58))
    await alarm.wake_at(due_time)
    assert google.token_requests == 1

    clock.advance(timedelta(minutes=1))
    await alarm.wake_at(due_time)
    assert google.token_requests == 2
