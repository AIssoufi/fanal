"""Tests of the sending of the due e-mails, on in-memory doubles."""

from dataclasses import dataclass, field
from datetime import timedelta

import pytest

from fanal.application.emails.messages import EmailMessage, password_reset_payload
from fanal.application.emails.ports import EmailServices
from fanal.application.emails.send_due_emails import EmailReport, send_due_emails
from fanal.domain.jobs import JobStatus
from tests.application.auth.fakes import START, CountingUnitOfWork, FixedClock, InMemoryJobs

pytestmark = pytest.mark.anyio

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
class Doubles:
    """Doubles of a test, and the services of the use case built on them."""

    jobs: InMemoryJobs = field(default_factory=InMemoryJobs)
    sender: RecordingSender = field(default_factory=RecordingSender)
    unit_of_work: CountingUnitOfWork = field(default_factory=CountingUnitOfWork)

    @property
    def services(self) -> EmailServices:
        return EmailServices(
            jobs=self.jobs,
            sender=self.sender,
            clock=FixedClock(),
            unit_of_work=self.unit_of_work,
            web_app_url=WEB_APP_URL,
        )

    async def add_email(self, to: str, *, due_in: timedelta = timedelta(0)) -> None:
        """Queue a password reset e-mail to an address, due `due_in` after the start."""
        payload = password_reset_payload(to=to, name="Camille Roux", token=f"token-of-{to}")
        await self.jobs.enqueue(kind="send_email", payload=payload, run_at=START + due_in)


@pytest.fixture
def doubles() -> Doubles:
    """Doubles of the test, without any job."""
    return Doubles()


async def test_sends_the_due_e_mails_and_forgets_their_values(doubles: Doubles) -> None:
    await doubles.add_email("camille@maisonlumen.fr", due_in=-timedelta(minutes=1))
    await doubles.add_email("hugo@maisonlumen.fr")

    report = await send_due_emails(services=doubles.services)

    assert report == EmailReport(sent=2, failed=0)
    assert [message.to for message in doubles.sender.sent] == [
        "camille@maisonlumen.fr",
        "hugo@maisonlumen.fr",
    ]
    assert "jeton=token-of-camille" in doubles.sender.sent[0].text
    for job in doubles.jobs.jobs:
        assert (job.status, job.attempts) == (JobStatus.DONE, 1)
        assert job.payload == {"template": "password_reset"}
    assert doubles.unit_of_work.commits == 2


async def test_leaves_the_jobs_not_yet_due_or_of_another_kind(doubles: Doubles) -> None:
    await doubles.add_email("camille@maisonlumen.fr", due_in=timedelta(seconds=1))
    await doubles.jobs.enqueue(kind="publish_target", payload={}, run_at=START)

    report = await send_due_emails(services=doubles.services)

    assert report == EmailReport()
    assert {job.status for job in doubles.jobs.jobs} == {JobStatus.QUEUED}
    assert doubles.unit_of_work.commits == 0


async def test_records_a_failure_and_goes_on(doubles: Doubles) -> None:
    await doubles.add_email("camille@maisonlumen.fr", due_in=-timedelta(minutes=2))
    await doubles.jobs.enqueue(
        kind="send_email", payload={"template": "unknown"}, run_at=START - timedelta(minutes=1)
    )
    await doubles.add_email("hugo@maisonlumen.fr")
    doubles.sender.failing.add("camille@maisonlumen.fr")

    report = await send_due_emails(services=doubles.services)

    assert report == EmailReport(sent=1, failed=2)
    refused, unknown, sent = doubles.jobs.jobs
    assert (refused.status, refused.attempts) == (JobStatus.FAILED, 1)
    assert refused.last_error == "ConnectionError: No answer for camille@maisonlumen.fr"
    assert unknown.status == JobStatus.FAILED
    assert unknown.last_error == "InvalidEmailPayloadError: Unknown e-mail template: 'unknown'."
    assert sent.status == JobStatus.DONE
    assert doubles.unit_of_work.commits == 3


async def test_takes_at_most_the_limit(doubles: Doubles) -> None:
    for index in range(3):
        await doubles.add_email(f"visitor{index}@maisonlumen.fr")

    report = await send_due_emails(services=doubles.services, limit=2)

    assert report == EmailReport(sent=2)
    assert [job.status for job in doubles.jobs.jobs].count(JobStatus.QUEUED) == 1
