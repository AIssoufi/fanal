"""Heartbeat of Better Stack, which the API requests after each reset of the demo.

Better Stack sends an alert when the request does not come in time, so a reset that fails and a
reset that never runs raise the same alert. Whoever knows the address can send the signal in
place of the API: the address is a secret, which neither the logs nor Sentry may hold.
"""

import logging

import httpx
import sentry_sdk

logger = logging.getLogger(__name__)

REQUEST_TIMEOUT_SECONDS = 5.0
"""Longest wait for Better Stack, so that the reset never hangs on it."""


class BetterStackHeartbeat:
    """Requests the address of a heartbeat of Better Stack.

    Args:
        url: Secret address of the heartbeat.
        transport: Transport of the HTTP client; the network by default, a fake one in tests.
    """

    def __init__(self, *, url: str, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._url = url
        self._transport = transport

    async def beat(self) -> None:
        """Send the signal. Never raises: a signal that is lost costs a false alert, not the
        reset. The error is logged without its message or its traceback, which may hold the
        address."""
        try:
            response = await self._request()
        except (httpx.HTTPError, httpx.InvalidURL) as error:
            logger.error("The heartbeat could not be sent: %s.", type(error).__name__)
            return
        if not response.is_success:
            logger.error("The heartbeat was refused: status %d.", response.status_code)

    async def _request(self) -> httpx.Response:
        """Request the address in a Sentry scope of its own, since Sentry notes the address of
        each request of httpx and sends these notes with the next error."""
        with sentry_sdk.isolation_scope():
            async with httpx.AsyncClient(
                transport=self._transport, timeout=REQUEST_TIMEOUT_SECONDS
            ) as client:
                return await client.get(self._url)
