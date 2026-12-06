"""Tests of the delivery of the e-mails by Resend, on a fake transport: no request leaves."""

import json

import httpx
import pytest

from fanal.adapters.email.resend_sender import (
    MAX_ERROR_LENGTH,
    RESEND_EMAILS_URL,
    EmailDeliveryError,
    ResendEmailSender,
)
from fanal.application.emails.messages import EmailMessage

pytestmark = pytest.mark.anyio

API_KEY = "re_test_key"
"""Fake key of the Resend API."""

MESSAGE = EmailMessage(
    to="lea@example.com",
    subject="Choisir un nouveau mot de passe Fanal",
    text="Bonjour Léa,\n\nhttps://fanal.issoufi.fr/mot-de-passe-oublie?jeton=abc\n",
    html="<p>Bonjour Léa,</p>",
)
"""An e-mail to a real address."""


def sender_answering(
    status_code: int, body: str = '{"id": "4ef9a417"}'
) -> tuple[ResendEmailSender, list[httpx.Request]]:
    """Return a sender whose fake Resend answers each request with a status and a body, and
    the list of the requests it receives."""
    requests: list[httpx.Request] = []

    def answer(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return httpx.Response(status_code, text=body)

    return ResendEmailSender(api_key=API_KEY, transport=httpx.MockTransport(answer)), requests


async def test_sends_the_text_and_the_html_from_the_verified_domain() -> None:
    sender, requests = sender_answering(200)

    await sender.send(MESSAGE)

    [request] = requests
    assert request.method == "POST"
    assert str(request.url) == RESEND_EMAILS_URL
    assert request.headers["Authorization"] == f"Bearer {API_KEY}"
    assert json.loads(request.content) == {
        "from": "Fanal <fanal@mail.issoufi.fr>",
        "to": ["lea@example.com"],
        "reply_to": "fanal@issoufi.fr",
        "subject": "Choisir un nouveau mot de passe Fanal",
        "text": MESSAGE.text,
        "html": MESSAGE.html,
    }


@pytest.mark.parametrize("status_code", [401, 403, 422, 429, 500, 503])
async def test_raises_with_the_status_and_the_answer_when_resend_refuses(
    status_code: int,
) -> None:
    sender, _requests = sender_answering(
        status_code, '{"name": "validation_error", "message": "Invalid `to` field."}'
    )

    with pytest.raises(EmailDeliveryError) as raised:
        await sender.send(MESSAGE)

    assert str(raised.value) == (
        f'Resend answered {status_code}: {{"name": "validation_error", '
        '"message": "Invalid `to` field."}'
    )
    assert API_KEY not in str(raised.value)


async def test_cuts_a_long_answer_and_reads_an_answer_that_is_not_json() -> None:
    sender, _requests = sender_answering(502, "x" * (MAX_ERROR_LENGTH * 2))

    with pytest.raises(EmailDeliveryError) as raised:
        await sender.send(MESSAGE)

    assert str(raised.value) == f"Resend answered 502: {'x' * MAX_ERROR_LENGTH}"


async def test_reports_an_empty_answer() -> None:
    sender, _requests = sender_answering(500, "")

    with pytest.raises(EmailDeliveryError, match=r"^Resend answered 500: $"):
        await sender.send(MESSAGE)


async def test_lets_a_network_error_through_for_the_job_to_try_again() -> None:
    def fail(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Resend is unreachable", request=request)

    sender = ResendEmailSender(api_key=API_KEY, transport=httpx.MockTransport(fail))

    with pytest.raises(httpx.ConnectError):
        await sender.send(MESSAGE)
