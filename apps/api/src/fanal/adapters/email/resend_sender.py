"""E-mails delivered by Resend, through its HTTP API, in production."""

from typing import Any

import httpx

from fanal.adapters.email.mime import REPLY_TO, SENDER
from fanal.application.emails.messages import EmailMessage

RESEND_EMAILS_URL = "https://api.resend.com/emails"
"""Route of the Resend API that sends one e-mail."""

REQUEST_TIMEOUT_SECONDS = 10.0
"""Longest wait for Resend: past it, the job tries again later rather than holding the run."""

MAX_ERROR_LENGTH = 300
"""Most characters of the answer of Resend that an error keeps, for the `last_error` of a job."""


class EmailDeliveryError(Exception):
    """Resend refused an e-mail or failed to take it. The message holds its status and answer,
    never the key nor the e-mail itself."""


class ResendEmailSender:
    """Sends each e-mail through the API of Resend, its plain text and its HTML together, from
    `Fanal <fanal@mail.issoufi.fr>`, the domain verified on Resend.

    Args:
        api_key: Key of the Resend API, from the `RESEND_API_KEY` secret.
        transport: Transport of the HTTP client; the network by default, a fake one in tests.
    """

    def __init__(self, *, api_key: str, transport: httpx.AsyncBaseTransport | None = None) -> None:
        self._api_key = api_key
        self._transport = transport

    async def send(self, message: EmailMessage) -> None:
        """Hand one e-mail to Resend.

        Raises:
            EmailDeliveryError: When Resend answers with an error status.
            httpx.HTTPError: When Resend cannot be reached in time.
        """
        async with httpx.AsyncClient(
            transport=self._transport, timeout=REQUEST_TIMEOUT_SECONDS
        ) as client:
            response = await client.post(
                RESEND_EMAILS_URL,
                headers={"Authorization": f"Bearer {self._api_key}"},
                json=resend_payload(message),
            )
        if response.is_error:
            raise EmailDeliveryError(
                f"Resend answered {response.status_code}: {response.text[:MAX_ERROR_LENGTH]}"
            )


def resend_payload(message: EmailMessage) -> dict[str, Any]:
    """Return the body of the request that sends an e-mail, as the Resend API reads it."""
    return {
        "from": SENDER,
        "to": [message.to],
        "reply_to": REPLY_TO,
        "subject": message.subject,
        "text": message.text,
        "html": message.html,
    }
