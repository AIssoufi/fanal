"""What sending the e-mails needs from the outside, as interfaces."""

from typing import Protocol

from fanal.application.emails.messages import EmailMessage


class EmailSender(Protocol):
    """Delivers the e-mails: Resend in production (T05c), the logs on a developer's machine."""

    async def send(self, message: EmailMessage) -> None:
        """Deliver one e-mail.

        Raises:
            Exception: Any error of the delivery, which the job records.
        """
        ...
