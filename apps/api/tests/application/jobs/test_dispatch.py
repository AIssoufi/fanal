"""Tests of the dispatcher on in-memory doubles: the e-mails and the targets that are due, the new
tries after a failure, the posts once their targets are settled, and the daily posts."""

import uuid
from datetime import UTC, datetime, timedelta

import pytest

from fanal.application.emails.messages import post_approved_payload
from fanal.application.jobs.dispatch import DispatchReport
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.application.publishing.ports import PublishError, PublishMedia
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from tests.application.auth.fakes import START
from tests.application.emails.text_reading import read_text
from tests.application.jobs.fakes import WEB_APP_URL, Doubles
from tests.application.publishing.fakes import WORKSPACE_ID

pytestmark = pytest.mark.anyio

EXPIRED_TIKTOK_ANSWER = (
    "La connexion à TikTok a expiré\u00a0: reconnectez le compte dans Fanal pour publier."
)
"""Answer that a target gets on a TikTok account whose connection ended."""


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
    assert "jeton=token-of-camille" in read_text(doubles.sender.sent[0].text)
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
    assert refused.last_error == "ConnectionError: No answer for [address]"
    assert refused.payload["to"] == "camille@maisonlumen.fr"
    assert (unknown.status, unknown.attempts) == (JobStatus.FAILED, 1)
    assert unknown.last_error == "InvalidEmailPayloadError: Unknown e-mail template: 'unknown'."
    assert sent.status == JobStatus.DONE
    assert doubles.unit_of_work.commits == 3


async def test_forgets_the_address_of_an_e_mail_that_failed_for_good(doubles: Doubles) -> None:
    await doubles.add_email("camille@maisonlumen.fr")
    await doubles.jobs.enqueue(
        kind="send_email",
        payload={"template": "password_reset", "to": "hugo@maisonlumen.fr"},
        run_at=START,
    )
    doubles.sender.failing.add("camille@maisonlumen.fr")

    for delay in (0, 1, 5, 15, 15):
        doubles.clock.advance(timedelta(minutes=delay))
        await doubles.dispatch()

    for job in doubles.jobs.jobs:
        assert job.status is JobStatus.FAILED
        assert job.payload == {"template": "password_reset"}
        assert "maisonlumen.fr" not in (job.last_error or "")


HUGO_ID, CAMILLE_ID = uuid.uuid4(), uuid.uuid4()
"""Accounts of the e-mails of a review: Hugo, who submitted the post, and Camille, who reviewed
it."""


async def add_approval(doubles: Doubles) -> None:
    """Queue the e-mail that tells Hugo that Camille approved his post."""
    await doubles.jobs.enqueue(
        kind="send_email",
        payload=post_approved_payload(
            to="hugo@maisonlumen.fr",
            recipient_id=HUGO_ID,
            name="Hugo Martin",
            reviewer="Camille Roux",
            reviewer_id=CAMILLE_ID,
            workspace="Maison Lumen",
            post_id=uuid.uuid4(),
            post_name="Nouvelles suspensions",
        ),
        run_at=START,
    )


async def test_sends_nothing_to_an_account_deleted_since(doubles: Doubles) -> None:
    await add_approval(doubles)
    doubles.accounts.deleted.add(HUGO_ID)

    assert await doubles.dispatch() == DispatchReport(skipped=1)

    [job] = doubles.jobs.jobs
    assert doubles.sender.sent == []
    assert (job.status, job.payload) == (JobStatus.DONE, {"template": "post_approved"})


async def test_names_no_account_deleted_since(doubles: Doubles) -> None:
    await add_approval(doubles)
    doubles.accounts.deleted.add(CAMILLE_ID)

    assert await doubles.dispatch() == DispatchReport(done=1)

    [email] = doubles.sender.sent
    assert email.to == "hugo@maisonlumen.fr"
    assert "Un ancien membre a validé « Nouvelles suspensions »." in read_text(email.text)
    assert "Camille" not in email.text + email.html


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


async def test_publishes_the_text_signed_by_each_account(doubles: Doubles) -> None:
    facebook, x = await doubles.schedule(Network.FACEBOOK, Network.X)
    facebook.signature = "Maison Lumen"

    await doubles.dispatch()

    bodies = {request.network: request.body for request in doubles.publisher.requests}
    assert bodies == {
        Network.FACEBOOK: "Nos suspensions arrivent jeudi.\n\nMaison Lumen",
        Network.X: "Nos suspensions arrivent jeudi.",
    }
    assert x.signature == ""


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
        assert (target.attempts, target.first_attempt_at, target.last_attempt_at) == (
            1,
            START,
            START,
        )
    post = doubles.publishing.post_of(x)
    assert (post.status, post.updated_at) == (PostStatus.PUBLISHED, START)
    assert {job.status for job in doubles.jobs.jobs} == {JobStatus.DONE}
    assert doubles.publishing.posts == [post]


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
    assert (target.attempts, target.first_attempt_at, target.last_attempt_at) == (
        3,
        START,
        START + timedelta(minutes=6),
    )
    assert target.published_at == START + timedelta(minutes=6)
    assert doubles.publishing.post_of(target).status is PostStatus.PUBLISHED


async def test_fails_a_target_and_its_post_after_the_fifth_try(doubles: Doubles) -> None:
    facebook, x = await doubles.schedule(Network.FACEBOOK, Network.X)
    doubles.publisher.refusing.add(Network.X)

    assert await doubles.dispatch() == DispatchReport(done=1, retried=1)
    for delay in (1, 5, 15):
        doubles.clock.advance(timedelta(minutes=delay))
        assert await doubles.dispatch() == DispatchReport(retried=1)
    doubles.clock.advance(timedelta(minutes=15))
    # The failure queues the e-mail to the author, due at once: the same run sends it.
    assert await doubles.dispatch() == DispatchReport(done=1, failed=1)

    assert len(doubles.publisher.requests) == 6
    assert facebook.status is TargetStatus.PUBLISHED
    assert (x.status, x.last_error) == (TargetStatus.FAILED, "x a refusé la publication.")
    assert (x.attempts, x.first_attempt_at, x.last_attempt_at) == (
        5,
        START,
        START + timedelta(minutes=36),
    )
    assert (facebook.attempts, x.published_at) == (1, None)
    x_job = doubles.jobs.jobs[1]
    assert (x_job.status, x_job.attempts) == (JobStatus.FAILED, 5)
    assert x_job.last_error == "PublishError: x a refusé la publication."
    post = doubles.publishing.post_of(x)
    assert (post.status, post.updated_at) == (PostStatus.FAILED, START + timedelta(minutes=36))
    [email] = doubles.sender.sent
    assert (email.to, email.subject) == (
        "camille@maisonlumen.fr",
        "Votre publication n’est pas partie sur X",
    )
    assert "Fanal n’a pas pu publier « Arrivage du jeudi » sur X, malgré 5 tentatives." in (
        read_text(email.text)
    )
    assert f"{WEB_APP_URL}/publier/{post.id}" in read_text(email.text)

    doubles.clock.advance(timedelta(hours=1))
    assert await doubles.dispatch() == DispatchReport()
    assert len(doubles.sender.sent) == 1


async def test_keeps_the_answer_while_retrying_until_the_last_try(doubles: Doubles) -> None:
    [target] = await doubles.schedule()
    doubles.publisher.crash = PublishError(
        "Refus simulé.", answer_while_retrying="Refus simulé. Fanal réessaie."
    )

    assert await doubles.dispatch() == DispatchReport(retried=1)
    assert (target.status, target.last_error) == (
        TargetStatus.PENDING,
        "Refus simulé. Fanal réessaie.",
    )
    for delay in (1, 5, 15):
        doubles.clock.advance(timedelta(minutes=delay))
        assert await doubles.dispatch() == DispatchReport(retried=1)
    assert target.last_error == "Refus simulé. Fanal réessaie."
    doubles.clock.advance(timedelta(minutes=15))
    await doubles.dispatch()

    assert (target.status, target.last_error, target.attempts) == (
        TargetStatus.FAILED,
        "Refus simulé.",
        5,
    )
    assert doubles.jobs.jobs[0].last_error == "PublishError: Refus simulé."


async def test_keeps_no_answer_for_an_error_of_fanal(doubles: Doubles) -> None:
    [target] = await doubles.schedule()
    doubles.publisher.crash = RuntimeError("Bug of a connector")

    assert await doubles.dispatch() == DispatchReport(retried=1)

    assert (target.status, target.last_error, target.attempts) == (TargetStatus.PENDING, None, 1)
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


async def test_schedules_a_daily_post_again_once_published(doubles: Doubles) -> None:
    media = (PublishMedia(key="lumen/1.jpg", mime_type="image/jpeg", alt_text="Une suspension"),)
    first = doubles.publishing.add_post(
        networks=(Network.FACEBOOK, Network.X),
        body="Le texte",
        thread=("Étape 2",),
        media=media,
        repeat_rule=RepeatRule.DAILY,
    )
    for target in first:
        await doubles.jobs.enqueue(
            kind=PUBLISH_TARGET_JOB,
            payload=publish_target_payload(
                post_id=target.key.post_id, account_id=target.key.account_id
            ),
            run_at=START,
            workspace_id=WORKSPACE_ID,
        )

    assert await doubles.dispatch() == DispatchReport(done=2)

    published, tomorrow = doubles.publishing.posts
    assert published.status is PostStatus.PUBLISHED
    assert (tomorrow.status, tomorrow.scheduled_at) == (
        PostStatus.SCHEDULED,
        START + timedelta(days=1),
    )
    assert (tomorrow.body, tomorrow.thread, tomorrow.media) == ("Le texte", ("Étape 2",), media)
    assert (tomorrow.repeat_rule, tomorrow.created_at) == (RepeatRule.DAILY, START)
    targets = doubles.publishing.targets_of(tomorrow)
    assert [target.key.account_id for target in targets] == [
        target.key.account_id for target in first
    ]
    assert {target.status for target in targets} == {TargetStatus.PENDING}
    assert {target.id for target in targets}.isdisjoint(target.id for target in first)
    assert [(job.payload, job.run_at, job.workspace_id) for job in doubles.queued_jobs()] == [
        (
            publish_target_payload(post_id=tomorrow.id, account_id=target.key.account_id),
            START + timedelta(days=1),
            WORKSPACE_ID,
        )
        for target in targets
    ]

    # Not yet due an hour before; then the next day comes, and the one after.
    doubles.clock.advance(timedelta(hours=23))
    assert await doubles.dispatch() == DispatchReport()
    doubles.clock.advance(timedelta(hours=1))
    assert await doubles.dispatch() == DispatchReport(done=2)
    assert [post.scheduled_at for post in doubles.publishing.posts] == [
        START,
        START + timedelta(days=1),
        START + timedelta(days=2),
    ]
    assert [post.status for post in doubles.publishing.posts] == [
        PostStatus.PUBLISHED,
        PostStatus.PUBLISHED,
        PostStatus.SCHEDULED,
    ]


async def test_repeats_a_daily_post_once_all_its_targets_are_published(
    doubles: Doubles,
) -> None:
    await doubles.schedule(Network.FACEBOOK, Network.X, repeat_rule=RepeatRule.DAILY)
    doubles.publisher.refusals_left = 1

    assert await doubles.dispatch() == DispatchReport(done=1, retried=1)
    assert len(doubles.publishing.posts) == 1

    doubles.clock.advance(timedelta(minutes=1))
    assert await doubles.dispatch() == DispatchReport(done=1)
    assert len(doubles.publishing.posts) == 2
    assert doubles.publishing.posts[1].scheduled_at == START + timedelta(days=1)


async def test_does_not_repeat_a_daily_post_that_failed(doubles: Doubles) -> None:
    await doubles.schedule(Network.FACEBOOK, Network.X, repeat_rule=RepeatRule.DAILY)
    doubles.publisher.refusing = {Network.X}

    for delay in (0, 1, 5, 15, 15):
        doubles.clock.advance(timedelta(minutes=delay))
        await doubles.dispatch()

    [post] = doubles.publishing.posts
    assert post.status is PostStatus.FAILED
    assert doubles.queued_jobs() == []


async def test_repeats_a_late_daily_post_on_the_next_day_to_come(doubles: Doubles) -> None:
    await doubles.schedule(repeat_rule=RepeatRule.DAILY)
    doubles.clock.advance(timedelta(days=3))

    assert await doubles.dispatch() == DispatchReport(done=1)

    assert doubles.publishing.posts[1].scheduled_at == START + timedelta(days=4)
    assert [job.run_at for job in doubles.queued_jobs()] == [START + timedelta(days=4)]


@pytest.mark.parametrize(
    ("time_zone", "expected"),
    [
        # 10 a.m. in New York: 3 p.m. in UTC, then 2 p.m. once New York changes, on 14 March.
        ("America/New_York", datetime(2027, 3, 14, 14, 0, tzinfo=UTC)),
        # Paris changes two weeks later: its time stays 3 p.m. in UTC.
        ("Europe/Paris", datetime(2027, 3, 14, 15, 0, tzinfo=UTC)),
        (None, datetime(2027, 3, 14, 15, 0, tzinfo=UTC)),
        ("Mars/Olympus", datetime(2027, 3, 14, 15, 0, tzinfo=UTC)),
    ],
    ids=["author in new york", "author in paris", "author gone", "unknown zone"],
)
async def test_keeps_the_time_of_the_day_of_the_author(
    doubles: Doubles, time_zone: str | None, expected: datetime
) -> None:
    doubles.clock.current = datetime(2027, 3, 13, 15, 0, tzinfo=UTC)
    targets = doubles.publishing.add_post(
        scheduled_at=doubles.clock.current, repeat_rule=RepeatRule.DAILY, time_zone=time_zone
    )
    await doubles.jobs.enqueue(
        kind=PUBLISH_TARGET_JOB,
        payload=publish_target_payload(
            post_id=targets[0].key.post_id, account_id=targets[0].key.account_id
        ),
        run_at=doubles.clock.current,
        workspace_id=WORKSPACE_ID,
    )

    await doubles.dispatch()

    assert doubles.publishing.posts[1].scheduled_at == expected


async def test_does_not_repeat_a_daily_post_without_a_date(doubles: Doubles) -> None:
    [target] = doubles.publishing.add_post(scheduled_at=None, repeat_rule=RepeatRule.DAILY)
    await doubles.jobs.enqueue(
        kind=PUBLISH_TARGET_JOB,
        payload=publish_target_payload(
            post_id=target.key.post_id, account_id=target.key.account_id
        ),
        run_at=START,
        workspace_id=WORKSPACE_ID,
    )

    assert await doubles.dispatch() == DispatchReport(done=1)

    assert len(doubles.publishing.posts) == 1


async def fail_everywhere(doubles: Doubles) -> None:
    """Refuse every try of every network, until the posts of the doubles fail."""
    doubles.publisher.refusing = set(Network)
    for delay in (0, 1, 5, 15, 15):
        doubles.clock.advance(timedelta(minutes=delay))
        await doubles.dispatch()


async def test_names_every_network_that_refused_the_post_in_their_order(
    doubles: Doubles,
) -> None:
    await doubles.schedule(Network.X, Network.FACEBOOK, Network.LINKEDIN)
    doubles.publishing.posts[0].title = None
    doubles.publishing.posts[
        0
    ].body = "Nos nouvelles suspensions en verre soufflé arrivent jeudi en boutique."

    await fail_everywhere(doubles)

    [email] = doubles.sender.sent
    assert email.subject == "Votre publication n’est pas partie sur Facebook, LinkedIn et X"
    assert "« Nos nouvelles suspensions en verre soufflé… »" in read_text(email.text)
    assert [job.payload for job in doubles.jobs.jobs if job.kind == "send_email"] == [
        {"template": "publish_failed"}
    ]


async def test_tells_nobody_once_the_author_is_gone(doubles: Doubles) -> None:
    await doubles.schedule()
    doubles.publishing.posts[0].author_email = None

    await fail_everywhere(doubles)

    assert doubles.publishing.posts[0].status is PostStatus.FAILED
    assert doubles.sender.sent == []
    assert [job.kind for job in doubles.jobs.jobs] == [PUBLISH_TARGET_JOB]


async def test_tells_nobody_of_a_published_post(doubles: Doubles) -> None:
    await doubles.schedule(Network.FACEBOOK, Network.X)
    doubles.publisher.refusals_left = 4

    for delay in (0, 1, 5, 15):
        doubles.clock.advance(timedelta(minutes=delay))
        await doubles.dispatch()

    assert doubles.publishing.posts[0].status is PostStatus.PUBLISHED
    assert doubles.sender.sent == []


async def test_fails_a_try_on_an_account_whose_token_ended_without_calling_the_network(
    doubles: Doubles,
) -> None:
    [target] = await doubles.schedule(Network.TIKTOK)
    target.account_expires_at = START

    assert await doubles.dispatch() == DispatchReport(retried=1)

    assert doubles.publisher.requests == []
    assert (target.status, target.last_error, target.attempts) == (
        TargetStatus.PENDING,
        EXPIRED_TIKTOK_ANSWER,
        1,
    )
    assert doubles.jobs.jobs[0].last_error == f"PublishError: {EXPIRED_TIKTOK_ANSWER}"


async def test_publishes_on_an_account_until_its_token_ends(doubles: Doubles) -> None:
    [target] = await doubles.schedule(Network.TIKTOK)
    target.account_expires_at = START + timedelta(microseconds=1)

    assert await doubles.dispatch() == DispatchReport(done=1)

    assert target.status is TargetStatus.PUBLISHED


async def test_fails_a_try_on_an_account_saved_as_expired(doubles: Doubles) -> None:
    [target] = await doubles.schedule(Network.TIKTOK)
    target.account_status = AccountStatus.EXPIRED

    assert await doubles.dispatch() == DispatchReport(retried=1)

    assert doubles.publisher.requests == []
    assert target.last_error == EXPIRED_TIKTOK_ANSWER


async def test_publishes_once_the_account_is_reconnected_before_the_last_try(
    doubles: Doubles,
) -> None:
    [target] = await doubles.schedule(Network.TIKTOK)
    target.account_expires_at = START
    assert await doubles.dispatch() == DispatchReport(retried=1)

    target.account_expires_at = START + timedelta(days=60)
    doubles.clock.advance(timedelta(minutes=1))

    assert await doubles.dispatch() == DispatchReport(done=1)
    assert (target.status, target.last_error, target.attempts) == (
        TargetStatus.PUBLISHED,
        None,
        2,
    )
