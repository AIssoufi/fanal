"""Tests of `POST /internal/dispatch` on in-memory doubles: who may call it, what it answers, and
its absence from the OpenAPI document.

`tests/api/posts/test_database.py` calls it on Postgres.
"""

from collections.abc import Iterator
from dataclasses import replace
from datetime import timedelta
from http import HTTPStatus

import anyio
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.adapters.security.internal_callers import InternalCallers, SchedulerTokens
from fanal.api.internal.dependencies import get_dispatch_services
from fanal.application.jobs.dispatch import DISPATCH_BATCH_SIZE
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus
from fanal.domain.social_accounts import Network
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.security.scheduler_keys import (
    AUDIENCE,
    NOW,
    SERVICE_ACCOUNT,
    FakeSigningKeys,
    scheduler_token,
)
from tests.adapters.security.scheduler_keys import (
    INTERNAL_SECRET as SECRET,
)
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import START
from tests.application.jobs.fakes import Doubles, RecordingAlarm

DISPATCH_PATH = "/internal/dispatch"
"""Route that Cloud Tasks calls at the time of the jobs, and Cloud Scheduler each hour."""


def with_secret(settings: Settings) -> Settings:
    """Return the settings of the test with the shared secret, as `INTERNAL_SECRET` gives it."""
    return Settings(_env_file=None, **{**settings.model_dump(), "internal_secret": SECRET})


def bearer(token: str) -> dict[str, str]:
    """Return the header that carries a token."""
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture
def doubles() -> Doubles:
    """Doubles of the dispatcher, without any job."""
    return Doubles()


@pytest.fixture
def alarm() -> RecordingAlarm:
    """Alarm of the dispatcher, which records its wake-ups."""
    return RecordingAlarm()


@pytest.fixture
def app(settings: Settings, doubles: Doubles, alarm: RecordingAlarm) -> FastAPI:
    """Application with the secret of the tests, whose dispatcher runs on the doubles at the
    time of the clock of the tests."""
    application = create_app(with_secret(settings))
    application.dependency_overrides[get_dispatch_services] = lambda: doubles.services
    application.state.resources = replace(
        application.state.resources, clock=doubles.clock, dispatch_alarm=alarm
    )
    return application


@pytest.fixture
def internal_client(app: FastAPI) -> Iterator[TestClient]:
    """Client of the application with the secret of the tests."""
    with TestClient(app, base_url=BASE_URL) as client:
        yield client


def trust_cloud_scheduler(app: FastAPI, keys: FakeSigningKeys) -> None:
    """Make the application check the tokens of Cloud Scheduler on the keys of the tests, and
    forget the secret, as in production."""
    scheduler = SchedulerTokens(audience=AUDIENCE, service_account=SERVICE_ACCOUNT, keys=keys)
    app.state.resources = replace(
        app.state.resources, internal_callers=InternalCallers(secret=None, scheduler=scheduler)
    )


def test_runs_the_due_jobs_for_the_holder_of_the_secret(
    internal_client: TestClient, doubles: Doubles
) -> None:
    [target] = anyio.run(lambda: doubles.schedule(Network.X))
    anyio.run(lambda: doubles.add_email("camille@maisonlumen.fr"))

    response = internal_client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {"done": 2, "skipped": 0, "retried": 0, "failed": 0}
    assert doubles.publishing.post_of(target).status is PostStatus.PUBLISHED
    assert {job.status for job in doubles.jobs.jobs} == {JobStatus.DONE}


def test_reports_the_jobs_that_failed_with_a_success(
    internal_client: TestClient, doubles: Doubles
) -> None:
    anyio.run(lambda: doubles.schedule(Network.FACEBOOK, Network.X))
    doubles.publisher.refusing = {Network.X}

    response = internal_client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {"done": 1, "skipped": 0, "retried": 1, "failed": 0}


def test_answers_an_empty_report_without_due_jobs(
    internal_client: TestClient, alarm: RecordingAlarm
) -> None:
    response = internal_client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert response.json() == {"done": 0, "skipped": 0, "retried": 0, "failed": 0}
    assert alarm.due_times == []


def test_sets_the_wake_ups_of_the_jobs_due_within_seventy_minutes(
    internal_client: TestClient, doubles: Doubles, alarm: RecordingAlarm
) -> None:
    anyio.run(lambda: doubles.schedule(Network.X))
    anyio.run(lambda: doubles.add_email("camille@maisonlumen.fr"))
    anyio.run(lambda: doubles.add_email("lea@maisonlumen.fr", due_in=timedelta(minutes=30)))
    anyio.run(lambda: doubles.add_email("ines@maisonlumen.fr", due_in=timedelta(minutes=70)))
    anyio.run(lambda: doubles.add_email("hugo@maisonlumen.fr", due_in=timedelta(minutes=71)))
    doubles.publisher.refusing = {Network.X}

    response = internal_client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert response.json() == {"done": 1, "skipped": 0, "retried": 1, "failed": 0}
    assert alarm.calls == [
        [
            START + timedelta(minutes=1),
            START + timedelta(minutes=30),
            START + timedelta(minutes=70),
        ]
    ]


def test_wakes_again_for_the_jobs_left_by_a_run_at_its_limit(
    internal_client: TestClient, doubles: Doubles, alarm: RecordingAlarm
) -> None:
    async def add_emails() -> None:
        for index in range(DISPATCH_BATCH_SIZE + 1):
            await doubles.add_email(f"client{index}@example.com")

    anyio.run(add_emails)

    response = internal_client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert response.json()["done"] == DISPATCH_BATCH_SIZE
    assert alarm.due_times == [START]


def test_wakes_for_no_job_of_a_kind_that_no_run_takes(
    internal_client: TestClient, doubles: Doubles, alarm: RecordingAlarm
) -> None:
    anyio.run(lambda: doubles.jobs.enqueue(kind="unknown_kind", payload={}, run_at=START))

    internal_client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert alarm.due_times == []


@pytest.mark.parametrize(
    "headers",
    [
        {},
        bearer(SECRET[:-1]),
        bearer(SECRET.upper()),
        bearer(""),
        {"Authorization": SECRET},
        {"Authorization": f"Basic {SECRET}"},
        {"X-Internal-Secret": SECRET},
        bearer(scheduler_token()),
    ],
    ids=[
        "no header",
        "part of the secret",
        "secret in capitals",
        "empty token",
        "no scheme",
        "basic scheme",
        "another header",
        "token of cloud scheduler without its settings",
    ],
)
def test_refuses_any_other_caller(
    internal_client: TestClient, doubles: Doubles, headers: dict[str, str]
) -> None:
    anyio.run(lambda: doubles.schedule(Network.X))

    response = internal_client.post(DISPATCH_PATH, headers=headers)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")
    assert response.headers["WWW-Authenticate"] == "Bearer"
    assert doubles.publisher.requests == []
    assert {job.status for job in doubles.jobs.jobs} == {JobStatus.QUEUED}


def test_runs_the_due_jobs_for_cloud_scheduler(app: FastAPI, doubles: Doubles) -> None:
    trust_cloud_scheduler(app, FakeSigningKeys())
    anyio.run(lambda: doubles.schedule(Network.X))

    with TestClient(app, base_url=BASE_URL) as client:
        refused = client.post(DISPATCH_PATH, headers=bearer(SECRET))
        expired = client.post(
            DISPATCH_PATH, headers=bearer(scheduler_token(exp=int(NOW.timestamp())))
        )
        stranger = client.post(
            DISPATCH_PATH, headers=bearer(scheduler_token(email="someone@gmail.com"))
        )
        response = client.post(DISPATCH_PATH, headers=bearer(scheduler_token()))

    for refusal in (refused, expired, stranger):
        assert_problem(refusal, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")
    assert response.json() == {"done": 1, "skipped": 0, "retried": 0, "failed": 0}


def test_waits_for_the_keys_of_google_to_check_a_token(app: FastAPI, doubles: Doubles) -> None:
    trust_cloud_scheduler(app, FakeSigningKeys(unreachable=True))
    anyio.run(lambda: doubles.schedule(Network.X))

    with TestClient(app, base_url=BASE_URL) as client:
        response = client.post(DISPATCH_PATH, headers=bearer(scheduler_token()))

    assert_problem(
        response, status=HTTPStatus.SERVICE_UNAVAILABLE, code="scheduler-keys-unavailable"
    )
    assert doubles.publisher.requests == []


def test_lets_nobody_in_without_a_secret_nor_cloud_scheduler(client: TestClient) -> None:
    response = client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")


def test_checks_the_caller_before_the_database(settings: Settings) -> None:
    app = create_app(with_secret(settings))

    with TestClient(app, base_url=BASE_URL) as client:
        refused = client.post(DISPATCH_PATH)
        allowed = client.post(DISPATCH_PATH, headers=bearer(SECRET))

    assert_problem(refused, status=HTTPStatus.UNAUTHORIZED, code="invalid-internal-token")
    assert_problem(allowed, status=HTTPStatus.SERVICE_UNAVAILABLE, code="database-unavailable")


@pytest.mark.parametrize("method", ["GET", "PUT", "DELETE"])
def test_answers_only_a_post(internal_client: TestClient, method: str) -> None:
    response = internal_client.request(method, DISPATCH_PATH, headers=bearer(SECRET))

    assert response.status_code == HTTPStatus.METHOD_NOT_ALLOWED


def test_stays_out_of_the_openapi_document(internal_client: TestClient) -> None:
    paths = internal_client.get("/openapi.json").json()["paths"]

    assert not [path for path in paths if path.startswith("/internal")]
