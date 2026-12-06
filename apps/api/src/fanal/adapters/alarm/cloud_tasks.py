"""Wake-ups of the dispatcher by Cloud Tasks, in production (ADR 0009).

Each wake-up is a task of Cloud Tasks that calls `POST /internal/dispatch` at a whole minute,
with an OpenID Connect token of the account of Cloud Scheduler, which the API already lets in.
A task is named after its minute, so Cloud Tasks refuses a second one for the same minute: one
call of the dispatcher per minute at most, however many jobs fall due then.

The API calls the REST API of Cloud Tasks with the token of its own service account, which the
metadata server of Cloud Run gives: no client library.
"""

import logging
from collections.abc import Collection
from datetime import datetime, timedelta
from http import HTTPStatus
from typing import Any

import httpx

from fanal.adapters.alarm.minutes import wake_minutes
from fanal.application.auth.ports import Clock

logger = logging.getLogger(__name__)

CLOUD_TASKS_API_URL = "https://cloudtasks.googleapis.com/v2"
"""Address of the REST API of Cloud Tasks."""

METADATA_CREDENTIALS_URL = (
    "http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/token"
)
"""Route of the metadata server of Cloud Run that gives the access token of the service."""

METADATA_HEADERS = {"Metadata-Flavor": "Google"}
"""Header that the metadata server requires."""

REQUEST_TIMEOUT_SECONDS = 5.0
"""Longest wait for Cloud Tasks or the metadata server, so that a request never hangs on it."""

TOKEN_REFRESH_MARGIN = timedelta(minutes=1)
"""Time before its expiry at which the access token is fetched again."""

TASK_NAME_FORMAT = "dispatch-%Y%m%dT%H%MZ"
"""Name of the task of a minute, such as `dispatch-20261206T1446Z`."""

MAX_ERROR_LENGTH = 300
"""Most characters of an answer that an error keeps for the logs."""


class AlarmError(Exception):
    """Cloud Tasks or the metadata server answered with an error, or an unreadable token."""


WAKE_UP_ERRORS = (httpx.HTTPError, httpx.InvalidURL, AlarmError)
"""Errors that cost a wake-up but never the request that asked for it: the network, an
address that the settings got wrong, or an answer of Google."""


def task_body(
    *, queue: str, minute: datetime, dispatch_url: str, service_account: str, audience: str
) -> dict[str, Any]:
    """Return the body of the request that creates the task of a minute.

    Args:
        queue: Queue of the task, such as
            `projects/fanal-demo/locations/europe-west1/queues/fanal-dispatch`.
        minute: Whole minute, in UTC, at which the task calls the dispatcher.
        dispatch_url: Address of `POST /internal/dispatch`.
        service_account: Account whose OpenID Connect token the task gives.
        audience: Audience of that token, as the API expects it.
    """
    return {
        "task": {
            "name": f"{queue}/tasks/{minute.strftime(TASK_NAME_FORMAT)}",
            "scheduleTime": minute.strftime("%Y-%m-%dT%H:%M:%SZ"),
            "httpRequest": {
                "httpMethod": "POST",
                "url": dispatch_url,
                "oidcToken": {"serviceAccountEmail": service_account, "audience": audience},
            },
        }
    }


class CloudTasksAlarm:
    """Sets the wake-ups of the dispatcher as tasks of Cloud Tasks.

    Args:
        queue: Queue of Cloud Tasks, `projects/<project>/locations/<region>/queues/<name>`.
        dispatch_url: Address of `POST /internal/dispatch`, such as
            `https://api.fanal.issoufi.fr/internal/dispatch`.
        service_account: Account of Cloud Scheduler, whose token the tasks give.
        audience: Audience of the tokens, `SCHEDULER_AUDIENCE`.
        clock: Current time, in UTC.
        transport: Transport of the HTTP client; the network by default, a fake one in tests.
    """

    def __init__(
        self,
        *,
        queue: str,
        dispatch_url: str,
        service_account: str,
        audience: str,
        clock: Clock,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._queue = queue
        self._dispatch_url = dispatch_url
        self._service_account = service_account
        self._audience = audience
        self._clock = clock
        self._transport = transport
        self._token: str | None = None
        self._token_expiry: datetime | None = None

    @property
    def dispatch_url(self) -> str:
        """Address that the tasks call."""
        return self._dispatch_url

    async def wake_at(self, due_times: Collection[datetime]) -> None:
        """Create the task of each minute at which a job falls due. Never raises: an error is
        logged as an error, which Sentry reports, and its jobs wait for the next pass of Cloud
        Scheduler."""
        minutes = wake_minutes(due_times=due_times, now=self._clock.now())
        if not minutes:
            return
        async with httpx.AsyncClient(
            transport=self._transport, timeout=REQUEST_TIMEOUT_SECONDS
        ) as client:
            try:
                token = await self._access_token(client)
            except WAKE_UP_ERRORS:
                logger.exception("No token to wake the dispatcher.")
                return
            for minute in minutes:
                try:
                    await self._create_task(client=client, token=token, minute=minute)
                except WAKE_UP_ERRORS:
                    logger.exception("The dispatcher could not be woken at %s.", minute)

    async def _access_token(self, client: httpx.AsyncClient) -> str:
        """Return the access token of the service, fetched again shortly before it expires.

        Raises:
            AlarmError: When the metadata server answers with an error or without a token.
        """
        now = self._clock.now()
        cached_token = self._token
        if cached_token is not None and self._is_token_fresh(now):
            return cached_token
        response = await client.get(METADATA_CREDENTIALS_URL, headers=METADATA_HEADERS)
        if response.is_error:
            raise AlarmError(f"The metadata server answered {response.status_code}.")
        token, lifetime = read_token(response)
        self._token = token
        self._token_expiry = now + lifetime
        return token

    def _is_token_fresh(self, now: datetime) -> bool:
        """Tell whether the kept token lasts beyond the margin from now."""
        expiry = self._token_expiry
        return expiry is not None and now < expiry - TOKEN_REFRESH_MARGIN

    async def _create_task(
        self, *, client: httpx.AsyncClient, token: str, minute: datetime
    ) -> None:
        """Create the task of a minute; one that exists already is kept as it is.

        Raises:
            AlarmError: When Cloud Tasks refuses the task for another reason.
        """
        response = await client.post(
            f"{CLOUD_TASKS_API_URL}/{self._queue}/tasks",
            headers={"Authorization": f"Bearer {token}"},
            json=task_body(
                queue=self._queue,
                minute=minute,
                dispatch_url=self._dispatch_url,
                service_account=self._service_account,
                audience=self._audience,
            ),
        )
        is_already_set = response.status_code == HTTPStatus.CONFLICT
        if response.is_error and not is_already_set:
            raise AlarmError(
                f"Cloud Tasks answered {response.status_code}: {response.text[:MAX_ERROR_LENGTH]}"
            )


def read_token(response: httpx.Response) -> tuple[str, timedelta]:
    """Return the access token of an answer of the metadata server and how long it lasts.

    Raises:
        AlarmError: When the answer holds no token or no lifetime.
    """
    try:
        body = response.json()
    except ValueError as error:
        raise AlarmError("The metadata server answered no JSON.") from error
    if not isinstance(body, dict):
        raise AlarmError("The metadata server answered no token.")
    token = body.get("access_token")
    lifetime = body.get("expires_in")
    if not isinstance(token, str) or not token:
        raise AlarmError("The metadata server answered no token.")
    if not isinstance(lifetime, int) or isinstance(lifetime, bool) or lifetime <= 0:
        raise AlarmError("The metadata server answered no lifetime for its token.")
    return token, timedelta(seconds=lifetime)
