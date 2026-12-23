"""What sending the e-mails needs from the outside, as interfaces."""

import uuid
from collections.abc import Collection
from typing import Protocol

from fanal.application.emails.messages import EmailMessage
from fanal.application.jobs.ports import JobPayload


class EmailSender(Protocol):
    """Delivers the e-mails: Resend in production, the logs on a developer's machine."""

    async def send(self, message: EmailMessage) -> None:
        """Deliver one e-mail, its plain text and its HTML together (multipart/alternative, as
        `adapters/email/mime.py` writes it), so that each client shows the version it reads.

        Raises:
            Exception: Any error of the delivery, which the job records.
        """
        ...


class EmailAccounts(Protocol):
    """Accounts that an e-mail about to leave is sent to, or names."""

    async def hold_existing(self, user_ids: Collection[uuid.UUID]) -> set[uuid.UUID]:
        """Return which of these accounts still exist, and keep them from being deleted until the
        end of the transaction. An account being deleted at that moment is waited for."""
        ...


class WaitingEmails(Protocol):
    """E-mails still in the queue, as the deletion of an account settles them, in its
    transaction."""

    async def hold_about(
        self, *, user_id: uuid.UUID, email: str, workspace_ids: Collection[uuid.UUID]
    ) -> dict[uuid.UUID, JobPayload]:
        """Return the payloads of the queued e-mails that may be about a person, by job id: those
        sent to them, those that hold their id or their address, and those of their workspaces.

        They stay locked until the end of the transaction. An e-mail that a dispatcher is sending
        is waited for, and left out once it is sent.
        """
        ...

    async def drop(self, job_id: uuid.UUID) -> None:
        """Remove a queued e-mail, which never leaves."""
        ...

    async def rewrite(self, *, job_id: uuid.UUID, payload: JobPayload) -> None:
        """Replace the payload of a queued e-mail."""
        ...
