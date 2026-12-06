"""E-mails written in the logs instead of being delivered, on a developer's machine."""

import logging

from fanal.application.emails.messages import EmailMessage

logger = logging.getLogger(__name__)


class LoggingEmailSender:
    """Writes the plain text of each e-mail in the logs, links included: a developer reads it
    there, and reads the HTML with `fanal preview-emails`.

    It never suits production, where the logs would hold the links of the users.
    """

    async def send(self, message: EmailMessage) -> None:
        """Write the e-mail in the logs."""
        logger.info("E-mail to %s\nSubject: %s\n\n%s", message.to, message.subject, message.text)
