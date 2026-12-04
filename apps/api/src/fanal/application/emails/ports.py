"""What sending the e-mails needs from the outside, as interfaces."""

from dataclasses import dataclass
from typing import Protocol

from fanal.application.auth.ports import Clock, UnitOfWork
from fanal.application.emails.messages import EmailMessage
from fanal.application.jobs.ports import JobStore


class EmailSender(Protocol):
    """Delivers the e-mails: Resend in production (T05c), the logs on a developer's machine."""

    async def send(self, message: EmailMessage) -> None:
        """Deliver one e-mail.

        Raises:
            Exception: Any error of the delivery, which the job records.
        """
        ...


@dataclass(frozen=True)
class EmailServices:
    """Everything that sending the due e-mails depends on."""

    jobs: JobStore
    sender: EmailSender
    clock: Clock
    unit_of_work: UnitOfWork
    web_app_url: str
    """Address of the web app, where the links of the e-mails lead, without a trailing slash."""
