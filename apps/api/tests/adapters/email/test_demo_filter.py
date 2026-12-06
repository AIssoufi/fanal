"""Tests of the guard that keeps a real delivery away from the addresses of the demo."""

import logging

import pytest

from fanal.adapters.email.demo_filter import DemoAddressFilter
from fanal.application.emails.messages import EmailMessage

pytestmark = pytest.mark.anyio

RESET_LINK = "https://fanal.issoufi.fr/mot-de-passe-oublie?jeton=abc"
"""Link of a password reset, which must never reach the logs."""


class RecordingSender:
    """Delivery that keeps the e-mails it receives."""

    def __init__(self) -> None:
        self.sent: list[EmailMessage] = []

    async def send(self, message: EmailMessage) -> None:
        """Keep the e-mail."""
        self.sent.append(message)


def message_to(address: str) -> EmailMessage:
    """Return a password reset e-mail to an address."""
    return EmailMessage(
        to=address,
        subject="Choisir un nouveau mot de passe Fanal",
        text=f"Bonjour,\n\n{RESET_LINK}\n",
        html=f'<p><a href="{RESET_LINK}">Choisir un mot de passe</a></p>',
    )


@pytest.mark.parametrize(
    "address", ["camille@maisonlumen.fr", "Demo@MaisonLumen.FR", " paul@maisonlumen.fr "]
)
async def test_leaves_out_the_addresses_of_the_demo_without_logging_their_links(
    address: str, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO, logger="fanal.adapters.email")
    delivery = RecordingSender()

    await DemoAddressFilter(delivery).send(message_to(address))

    assert delivery.sent == []
    [record] = caplog.records
    assert record.getMessage() == (
        f"E-mail to {address} not sent, an address of the demo: "
        "Choisir un nouveau mot de passe Fanal"
    )
    assert RESET_LINK not in caplog.text


@pytest.mark.parametrize(
    "address", ["lea@example.com", "camille@maisonlumen.com", "camille@mail.maisonlumen.fr", ""]
)
async def test_hands_every_other_e_mail_to_the_delivery(
    address: str, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO, logger="fanal.adapters.email")
    delivery = RecordingSender()
    message = message_to(address)

    await DemoAddressFilter(delivery).send(message)

    assert delivery.sent == [message]
    assert caplog.records == []


async def test_lets_an_error_of_the_delivery_through() -> None:
    class FailingSender:
        async def send(self, message: EmailMessage) -> None:
            raise RuntimeError("Resend answered 500")

    with pytest.raises(RuntimeError, match="Resend answered 500"):
        await DemoAddressFilter(FailingSender()).send(message_to("lea@example.com"))
