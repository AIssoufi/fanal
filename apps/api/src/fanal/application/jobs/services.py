"""Everything that the dispatcher depends on, for every kind of job."""

from dataclasses import dataclass

from fanal.application.auth.ports import Clock, UnitOfWork
from fanal.application.emails.ports import EmailAccounts, EmailSender
from fanal.application.jobs.ports import JobStore
from fanal.application.media.ports import MediaFiles
from fanal.application.publishing.ports import Publisher, PublishingRepository


@dataclass(frozen=True)
class DispatchServices:
    """Dependencies of the dispatcher and of the jobs it runs."""

    jobs: JobStore
    publishing: PublishingRepository
    publisher: Publisher
    sender: EmailSender
    accounts: EmailAccounts
    """Accounts that the e-mails are sent to, or name."""
    media_files: MediaFiles
    """Files of the media, to delete those of a workspace that is gone."""
    clock: Clock
    unit_of_work: UnitOfWork
    web_app_url: str
    """Address of the web app, where the links of the e-mails lead, without a trailing slash."""
