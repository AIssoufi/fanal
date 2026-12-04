"""Tests of the dispatcher on in-memory doubles: the e-mails and the targets that are due, the new
tries after a failure, and the posts once their targets are settled."""

from dataclasses import dataclass, field
from datetime import timedelta

import pytest

from fanal.application.emails.messages import EmailMessage, password_reset_payload
from fanal.application.jobs.dispatch import DispatchReport, dispatch_due_jobs
from fanal.application.jobs.services import DispatchServices
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.application.publishing.ports import PublishMedia
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import Network
from tests.application.auth.fakes import START, CountingUnitOfWork, FixedClock, InMemoryJobs
from tests.application.publishing.fakes import (
    WORKSPACE_ID,
    FakeTarget,
    InMemoryPublishing,
    RecordingPublisher,
)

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
    """Doubles of a test, and the services of the dispatcher built on them."""

    jobs: InMemoryJobs = field(default_factory=InMemoryJobs)
    publishing: InMemoryPublishing = field(default_factory=InMemoryPublishing)
    publisher: RecordingPublisher = field(default_factory=RecordingPublisher)
    sender: RecordingSender = field(default_factory=RecordingSender)
    clock: FixedClock = field(default_factory=FixedClock)
    unit_of_work: CountingUnitOfWork = field(default_factory=CountingUnitOfWork)

    @property
    def services(self) -> DispatchServices:
        return DispatchServices(
            jobs=self.jobs,
            publishing=self.publishing,
            publisher=self.publisher,
            sender=self.sender,
            clock=self.clock,
            unit_of_work=self.unit_of_work,
            web_app_url=WEB_APP_URL,
        )

    async def add_email(self, to: str, *, due_in: timedelta = timedelta(0)) -> None:
        """Queue a password reset e-mail to an address, due `due_in` after the start."""
        payload = password_reset_payload(to=to, name="Camille Roux", token=f"token-of-{to}")
        await self.jobs.enqueue(kind="send_email", payload=payload, run_at=START + due_in)

    async def schedule(
        self, *networks: Network, due_in: timedelta = timedelta(0)
    ) -> list[FakeTarget]:
        """Add a scheduled post on these networks, X by default, with the job of each target due
        `due_in` after the start, as scheduling it does."""
        targets = self.publishing.add_post(networks=networks or (Network.X,))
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

    async def dispatch(self, *, limit: int = 20) -> DispatchReport:
        """Run the dispatcher once, at the time of the clock."""
        return await dispatch_due_jobs(services=self.services, limit=limit)


@pytest.fixture
def doubles() -> Doubles:
    """Doubles of the test, without any job."""
    return Doubles()


async def test_sends_the_due_e_mails_and_forgets_their_values(doubles: Doubles) -> None:
    await doubles.add_email("camille@maisonlumen.fr", due_in=-timedelta(minutes=1))
    await doubles.add_email("hugo@maisonlumen.fr")

    report = await doubles.dispatch()

    assert report == DispatchReport(done=2)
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
    await doubles.schedule(due_in=timedelta(minutes=5))
    await doubles.jobs.enqueue(kind="compute_stats", payload={}, run_at=START)

    report = await doubles.dispatch()

    assert report == DispatchReport()
    assert {job.status for job in doubles.jobs.jobs} == {JobStatus.QUEUED}
    assert doubles.publisher.requests == []
    assert doubles.unit_of_work.commits == 0


async def test_tries_a_refused_e_mail_again_and_fails_an_unreadable_one(
    doubles: Doubles,
) -> None:
    await doubles.add_email("camille@maisonlumen.fr", due_in=-timedelta(minutes=2))
    await doubles.jobs.enqueue(
        kind="send_email", payload={"template": "unknown"}, run_at=START - timedelta(minutes=1)
    )
    await doubles.add_email("hugo@maisonlumen.fr")
    doubles.sender.failing.add("camille@maisonlumen.fr")

    report = await doubles.dispatch()

    assert report == DispatchReport(done=1, retried=1, failed=1)
    refused, unknown, sent = doubles.jobs.jobs
    assert (refused.status, refused.attempts) == (JobStatus.QUEUED, 1)
    assert refused.run_at == START + timedelta(minutes=1)
    assert refused.last_error == "ConnectionError: No answer for camille@maisonlumen.fr"
    assert refused.payload["to"] == "camille@maisonlumen.fr"
    assert (unknown.status, unknown.attempts) == (JobStatus.FAILED, 1)
    assert unknown.last_error == "InvalidEmailPayloadError: Unknown e-mail template: 'unknown'."
    assert sent.status == JobStatus.DONE
    assert doubles.unit_of_work.commits == 3


async def test_takes_at_most_the_limit(doubles: Doubles) -> None:
    for index in range(3):
        await doubles.add_email(f"visitor{index}@maisonlumen.fr")

    report = await doubles.dispatch(limit=2)

    assert report == DispatchReport(done=2)
    assert [job.status for job in doubles.jobs.jobs].count(JobStatus.QUEUED) == 1


async def test_takes_nothing_with_a_limit_of_zero(doubles: Doubles) -> None:
    await doubles.add_email("camille@maisonlumen.fr")

    assert await doubles.dispatch(limit=0) == DispatchReport()
    assert doubles.sender.sent == []


async def test_publishes_every_target_then_the_post(doubles: Doubles) -> None:
    facebook, x = await doubles.schedule(Network.FACEBOOK, Network.X)

    report = await doubles.dispatch()

    assert report == DispatchReport(done=2)
    assert [request.idempotency_key for request in doubles.publisher.requests] == [
        facebook.id,
        x.id,
    ]
    for target in (facebook, x):
        assert target.status is TargetStatus.PUBLISHED
        assert target.external_id == f"ext-{target.id}"
        assert target.published_at == START
    post = doubles.publishing.post_of(x)
    assert (post.status, post.updated_at) == (PostStatus.PUBLISHED, START)
    assert {job.status for job in doubles.jobs.jobs} == {JobStatus.DONE}


async def test_tries_a_refused_target_again_until_it_goes_out(doubles: Doubles) -> None:
    [target] = await doubles.schedule()
    doubles.publisher.refusals_left = 2

    assert await doubles.dispatch() == DispatchReport(retried=1)
    [job] = doubles.jobs.jobs
    assert (job.status, job.attempts, job.run_at) == (
        JobStatus.QUEUED,
        1,
        START + timedelta(minutes=1),
    )
    assert (target.status, target.last_error) == (
        TargetStatus.PENDING,
        "X a refusé la publication : réessayez plus tard.",
    )
    assert doubles.publishing.post_of(target).status is PostStatus.SCHEDULED

    # Not yet due: the next try waits its minute.
    doubles.clock.advance(timedelta(seconds=59))
    assert await doubles.dispatch() == DispatchReport()

    doubles.clock.advance(timedelta(seconds=1))
    assert await doubles.dispatch() == DispatchReport(retried=1)
    assert job.run_at == START + timedelta(minutes=6)

    doubles.clock.advance(timedelta(minutes=5))
    assert await doubles.dispatch() == DispatchReport(done=1)
    assert (target.status, target.last_error) == (TargetStatus.PUBLISHED, None)
    assert (job.status, job.attempts) == (JobStatus.DONE, 3)
    assert doubles.publishing.post_of(target).status is PostStatus.PUBLISHED


async def test_fails_a_target_and_its_post_after_the_fifth_try(doubles: Doubles) -> None:
    facebook, x = await doubles.schedule(Network.FACEBOOK, Network.X)
    doubles.publisher.refusing.add(Network.X)

    assert await doubles.dispatch() == DispatchReport(done=1, retried=1)
    for delay in (1, 5, 15):
        doubles.clock.advance(timedelta(minutes=delay))
        assert await doubles.dispatch() == DispatchReport(retried=1)
    doubles.clock.advance(timedelta(minutes=15))
    assert await doubles.dispatch() == DispatchReport(failed=1)

    assert len(doubles.publisher.requests) == 6
    assert facebook.status is TargetStatus.PUBLISHED
    assert (x.status, x.last_error) == (TargetStatus.FAILED, "x a refusé la publication.")
    x_job = doubles.jobs.jobs[1]
    assert (x_job.status, x_job.attempts) == (JobStatus.FAILED, 5)
    assert x_job.last_error == "PublishError: x a refusé la publication."
    post = doubles.publishing.post_of(x)
    assert (post.status, post.updated_at) == (PostStatus.FAILED, START + timedelta(minutes=36))

    doubles.clock.advance(timedelta(hours=1))
    assert await doubles.dispatch() == DispatchReport()


async def test_keeps_no_answer_for_an_error_of_fanal(doubles: Doubles) -> None:
    [target] = await doubles.schedule()
    doubles.publisher.crash = RuntimeError("Bug of a connector")

    assert await doubles.dispatch() == DispatchReport(retried=1)

    assert (target.status, target.last_error) == (TargetStatus.PENDING, None)
    assert doubles.jobs.jobs[0].last_error == "RuntimeError: Bug of a connector"


async def test_never_publishes_a_target_twice(doubles: Doubles) -> None:
    [target] = await doubles.schedule()
    assert await doubles.dispatch() == DispatchReport(done=1)
    # A second job for the same target, such as a post scheduled again by mistake.
    await doubles.jobs.enqueue(
        kind=PUBLISH_TARGET_JOB,
        payload=publish_target_payload(
            post_id=target.key.post_id, account_id=target.key.account_id
        ),
        run_at=START,
        workspace_id=WORKSPACE_ID,
    )

    assert await doubles.dispatch() == DispatchReport(skipped=1)
    assert len(doubles.publisher.requests) == 1
    assert await doubles.dispatch() == DispatchReport()


@pytest.mark.parametrize("status", [PostStatus.DRAFT, PostStatus.PUBLISHED, PostStatus.FAILED])
async def test_skips_a_post_no_longer_scheduled(doubles: Doubles, status: PostStatus) -> None:
    [target] = await doubles.schedule()
    doubles.publishing.post_of(target).status = status

    assert await doubles.dispatch() == DispatchReport(skipped=1)
    assert doubles.publisher.requests == []
    assert doubles.jobs.jobs[0].status is JobStatus.DONE


async def test_skips_a_post_or_an_account_gone(doubles: Doubles) -> None:
    [gone_post] = await doubles.schedule()
    [gone_account] = await doubles.schedule()
    doubles.publishing.posts.remove(doubles.publishing.post_of(gone_post))
    doubles.publishing.targets.remove(gone_account)

    assert await doubles.dispatch() == DispatchReport(skipped=2)
    assert doubles.publisher.requests == []


@pytest.mark.parametrize(
    ("payload", "workspace"),
    [
        ({}, True),
        ({"post_id": "not a uuid", "account_id": "also not"}, True),
        ({"post_id": 3, "account_id": None}, True),
        (publish_target_payload(post_id=WORKSPACE_ID, account_id=WORKSPACE_ID), False),
    ],
)
async def test_fails_a_job_that_names_no_target(
    doubles: Doubles, payload: dict[str, object], workspace: bool
) -> None:
    await doubles.jobs.enqueue(
        kind=PUBLISH_TARGET_JOB,
        payload=payload,
        run_at=START,
        workspace_id=WORKSPACE_ID if workspace else None,
    )

    assert await doubles.dispatch() == DispatchReport(failed=1)
    [job] = doubles.jobs.jobs
    assert (job.status, job.attempts) == (JobStatus.FAILED, 1)
    assert job.last_error is not None
    assert job.last_error.startswith("ValueError: ")
    assert doubles.publishing.locked == []


async def test_sends_the_post_its_thread_and_its_media(doubles: Doubles) -> None:
    media = (PublishMedia(key="lumen/1.jpg", mime_type="image/jpeg", alt_text="Une suspension"),)
    [target] = doubles.publishing.add_post(
        networks=(Network.LINKEDIN,), body="Le texte", thread=("Étape 2",), media=media
    )
    await doubles.jobs.enqueue(
        kind=PUBLISH_TARGET_JOB,
        payload=publish_target_payload(
            post_id=target.key.post_id, account_id=target.key.account_id
        ),
        run_at=START,
        workspace_id=WORKSPACE_ID,
    )

    await doubles.dispatch()

    [request] = doubles.publisher.requests
    assert (request.network, request.handle) == (Network.LINKEDIN, "@maisonlumen")
    assert (request.body, request.thread, request.media) == ("Le texte", ("Étape 2",), media)
