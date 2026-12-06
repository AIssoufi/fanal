"""Guard of a real delivery: the addresses of the demo receive no e-mail."""

import logging

from fanal.application.emails.messages import EmailMessage
from fanal.application.emails.ports import EmailSender
from fanal.domain.demo import is_demo_address

logger = logging.getLogger(__name__)


class DemoAddressFilter:
    """Hands each e-mail to a real delivery, except those to an address of the demo, such as
    `camille@maisonlumen.fr`: the demo owns those addresses and nobody reads them
    (docs/demo.md, "No real delivery"). Such an e-mail counts as sent, and only its address
    and subject reach the logs, never its links.

    Args:
        sender: The real delivery, such as Resend.
    """

    def __init__(self, sender: EmailSender) -> None:
        self._sender = sender

    async def send(self, message: EmailMessage) -> None:
        """Send the e-mail, or leave it out when it goes to the demo."""
        if is_demo_address(message.to):
            logger.info(
                "E-mail to %s not sent, an address of the demo: %s", message.to, message.subject
            )
            return
        await self._sender.send(message)
