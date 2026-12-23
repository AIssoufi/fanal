"""Doubles of the dispatcher: an e-mail sender and an alarm that record, and the services of
the dispatcher built on in-memory doubles, with helpers to queue e-mails and posts."""

import uuid
from collections.abc import Collection
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from fanal.application.emails.messages import EmailMessage, password_reset_payload
from fanal.application.jobs.dispatch import DispatchReport, dispatch_due_jobs
from fanal.application.jobs.services import DispatchServices
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import RepeatRule
from fanal.domain.social_accounts import Network
from tests.application.auth.fakes import (
    START,
    CountingUnitOfWork,
    FakeJob,
    FixedClock,
    InMemoryJobs,
)
from tests.application.publishing.fakes import (
    WORKSPACE_ID,
    FakeTarget,
    InMemoryPublishing,
    RecordingPublisher,
)

WEB_APP_URL = "http://localhost:5173"
"""Address of the web app of the tests."""


@dataclass
class RecordingSender:
    """Sender that keeps the e-mails, and fails for the addresses it is told."""

    sent: list[EmailMessage] = field(default_factory=list)
    failing: set[str] = field(default_factory=set)

    async def send(self, message: EmailMessage) -> None:
        if message.to in self.failing:
            raise ConnectionError(f"No answer for {message.to}")
        self.sent.append(message)


@dataclass
class InMemoryEmailAccounts:
    """Accounts that all exist, but those a test deletes."""

    deleted: set[uuid.UUID] = field(default_factory=set)

    async def hold_existing(self, user_ids: Collection[uuid.UUID]) -> set[uuid.UUID]:
        return set(user_ids) - self.deleted


@dataclass
class RecordingMediaFiles:
    """Storage that keeps the keys of the files it deletes, and fails for those it is told."""

    deleted: list[str] = field(default_factory=list)
    failing: set[str] = field(default_factory=set)

    async def delete(self, *, key: str, now: datetime) -> None:
        if key in self.failing:
            raise ConnectionError(f"No answer for {key}")
        self.deleted.append(key)


@dataclass
class RecordingAlarm:
    """Alarm that keeps the due times it is asked to wake for, call by call."""

    calls: list[list[datetime]] = field(default_factory=list)

    async def wake_at(self, due_times: Collection[datetime]) -> None:
        self.calls.append(sorted(due_times))

    @property
    def due_times(self) -> list[datetime]:
        """Due times of all the calls, sorted."""
        return sorted(due_time for call in self.calls for due_time in call)


@dataclass
class Doubles:
    """Doubles of a test, and the services of the dispatcher built on them."""

    jobs: InMemoryJobs = field(default_factory=InMemoryJobs)
    publishing: InMemoryPublishing = field(default_factory=InMemoryPublishing)
    publisher: RecordingPublisher = field(default_factory=RecordingPublisher)
    sender: RecordingSender = field(default_factory=RecordingSender)
    accounts: InMemoryEmailAccounts = field(default_factory=InMemoryEmailAccounts)
    media_files: RecordingMediaFiles = field(default_factory=RecordingMediaFiles)
    clock: FixedClock = field(default_factory=FixedClock)
    unit_of_work: CountingUnitOfWork = field(default_factory=CountingUnitOfWork)

    @property
    def services(self) -> DispatchServices:
        return DispatchServices(
            jobs=self.jobs,
            publishing=self.publishing,
            publisher=self.publisher,
            sender=self.sender,
            accounts=self.accounts,
            media_files=self.media_files,
            clock=self.clock,
            unit_of_work=self.unit_of_work,
            web_app_url=WEB_APP_URL,
        )

    async def add_email(self, to: str, *, due_in: timedelta = timedelta(0)) -> None:
        """Queue a password reset e-mail to an address, due `due_in` after the start."""
        payload = password_reset_payload(
            to=to, recipient_id=uuid.uuid4(), name="Camille Roux", token=f"token-of-{to}"
        )
        await self.jobs.enqueue(kind="send_email", payload=payload, run_at=START + due_in)

    async def schedule(
        self,
        *networks: Network,
        due_in: timedelta = timedelta(0),
        repeat_rule: RepeatRule | None = None,
        time_zone: str | None = "Europe/Paris",
    ) -> list[FakeTarget]:
        """Add a scheduled post on these networks, X by default, with the job of each target due
        `due_in` after the start, as scheduling it does."""
        targets = self.publishing.add_post(
            networks=networks or (Network.X,),
            scheduled_at=START + due_in,
            repeat_rule=repeat_rule,
            time_zone=time_zone,
        )
        for target in targets:
            await self.jobs.enqueue(
                kind=PUBLISH_TARGET_JOB,
                payload=publish_target_payload(
                    post_id=target.key.post_id, account_id=target.key.account_id
                ),
                run_at=START + due_in,
                workspace_id=WORKSPACE_ID,
            )
        return targets

    def queued_jobs(self) -> list[FakeJob]:
        """Return the jobs still waiting to run."""
        return [job for job in self.jobs.jobs if job.status is JobStatus.QUEUED]

    async def dispatch(self, *, limit: int = 20) -> DispatchReport:
        """Run the dispatcher once, at the time of the clock."""
        return await dispatch_due_jobs(services=self.services, limit=limit)
