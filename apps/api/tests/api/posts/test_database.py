"""Tests of the routes of the posts and of the social accounts on Postgres: a whole draft
cycle, its scheduling, its publishing by the dispatcher and the repetition of a daily post, and
the isolation of the workspaces, which no post nor account crosses."""

import uuid
from collections.abc import Iterator
from dataclasses import dataclass, field, replace
from datetime import UTC, datetime, timedelta
from http import HTTPStatus
from typing import Any

import anyio
import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import Engine, create_engine, delete, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.engine import create_database_engine, create_session_factory
from fanal.adapters.database.models import (
    Job,
    Media,
    Membership,
    Post,
    PostMedia,
    PostTarget,
    SocialAccount,
    ThreadItem,
    User,
)
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.database.repositories.publishing import SqlPublishing
from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.adapters.publishers.simulator import SIMULATED_REFUSAL, SimulatorPublisher
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.application.jobs.dispatch import DispatchReport, dispatch_due_jobs
from fanal.application.jobs.services import DispatchServices
from fanal.application.publishing.ports import PublishedPost, Publisher, PublishRequest
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.adapters.security.scheduler_keys import INTERNAL_SECRET
from tests.api.posts.utils import utc_text
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, START, FixedClock

pytestmark = pytest.mark.database

TABLES = "users, workspaces, auth_attempts"
"""Tables that the tests empty, the others with them (`CASCADE`)."""


@dataclass(frozen=True)
class Member:
    """Member of a workspace signed in through the API."""

    headers: dict[str, str]
    """Header of their access token."""
    workspace_id: uuid.UUID
    account_id: uuid.UUID
    """Id of the X account of their workspace."""


@pytest.fixture(scope="module")
def posts_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("posts")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, posts_engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = posts_engine.url.render_as_string(hide_password=False)
    settings.internal_secret = SecretStr(INTERNAL_SECRET)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL) as test_client:
            yield test_client
    finally:
        with posts_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


@pytest.fixture
def db(posts_engine: Engine) -> Iterator[Session]:
    """Session that reads and prepares the rows of the application."""
    with Session(posts_engine) as session:
        yield session


def sign_up(client: TestClient, db: Session, *, email: str, workspace: str) -> Member:
    """Sign up the admin of a new workspace, and connect an X account to the workspace."""
    response = client.post(
        "/auth/signup",
        json={
            "name": "Camille Roux",
            "email": email,
            "password": PASSWORD,
            "workspace_name": workspace,
        },
    )
    assert response.status_code == HTTPStatus.CREATED
    user = db.scalars(select(User).where(User.email == email)).one()
    workspace_id = db.scalars(
        select(Membership.workspace_id).where(Membership.user_id == user.id)
    ).one()
    account = SocialAccount(
        workspace_id=workspace_id, network=Network.X, display_name=workspace, handle="@marque"
    )
    db.add(account)
    db.commit()
    return Member(
        headers={"Authorization": f"Bearer {response.json()['access_token']}"},
        workspace_id=workspace_id,
        account_id=account.id,
    )


def test_writes_lists_changes_and_deletes_a_draft(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")

    created = client.post(
        "/posts",
        json={
            "title": "Live depuis l’atelier",
            "body": "Rendez-vous jeudi.",
            "scheduled_at": "2026-12-04T17:30:00+01:00",
            "account_ids": [str(camille.account_id)],
            "thread": ["Étape 2", "Étape 3"],
        },
        headers=camille.headers,
    )
    post_id = created.json()["id"]
    listed = client.get(
        "/posts", params={"status": "draft", "network": "x", "q": "LIVE"}, headers=camille.headers
    )
    changed = client.patch(
        f"/posts/{post_id}",
        json={"title": None, "account_ids": [], "thread": ["Étape 3"]},
        headers=camille.headers,
    )
    deleted = client.delete(f"/posts/{post_id}", headers=camille.headers)

    assert created.status_code == HTTPStatus.CREATED
    assert created.json()["scheduled_at"] == "2026-12-04T16:30:00Z"
    assert created.json()["targets"][0]["handle"] == "@marque"
    assert created.json()["thread"] == ["Étape 2", "Étape 3"]
    assert [post["id"] for post in listed.json()["items"]] == [post_id]
    assert (changed.json()["title"], changed.json()["targets"]) == (None, [])
    assert (changed.json()["body"], changed.json()["thread"]) == ("Rendez-vous jeudi.", ["Étape 3"])
    assert deleted.status_code == HTTPStatus.NO_CONTENT
    assert db.scalars(select(Post)).all() == []


def test_reads_schedules_and_publishes_drafts(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    values = {
        "body": "Nos suspensions arrivent jeudi.",
        "scheduled_at": "2026-12-04T17:30:00+01:00",
        "account_ids": [str(camille.account_id)],
        "repeat_rule": "daily",
    }
    later_id = client.post("/posts", json=values, headers=camille.headers).json()["id"]
    now_id = client.post("/posts", json=values, headers=camille.headers).json()["id"]

    read = client.get(f"/posts/{later_id}", headers=camille.headers)
    scheduled = client.post(f"/posts/{later_id}/schedule", headers=camille.headers)
    again = client.post(f"/posts/{later_id}/schedule", headers=camille.headers)
    published = client.post(f"/posts/{now_id}/publish-now", headers=camille.headers)
    accounts = client.get("/accounts", headers=camille.headers)

    assert (read.json()["repeat_rule"], read.json()["status"]) == ("daily", "draft")
    assert scheduled.status_code == HTTPStatus.OK
    assert (scheduled.json()["status"], scheduled.json()["scheduled_at"]) == (
        "scheduled",
        "2026-12-04T16:30:00Z",
    )
    assert scheduled.json()["repeat_rule"] == "daily"
    assert_problem(again, status=HTTPStatus.CONFLICT, code="post-not-schedulable")
    assert (published.json()["status"], published.json()["scheduled_at"]) == (
        "scheduled",
        utc_text(START),
    )
    rows = db.scalars(select(Post.status).order_by(Post.status)).all()
    assert rows == [PostStatus.SCHEDULED, PostStatus.SCHEDULED]
    assert [(account["network"], account["status"]) for account in accounts.json()["items"]] == [
        ("x", "connected")
    ]


def test_refuses_a_draft_too_long_for_its_network(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = client.post(
        "/posts",
        json={
            "body": "a" * 281,
            "account_ids": [str(camille.account_id)],
            "thread": ["Étape 2", "b" * 281],
        },
        headers=camille.headers,
    ).json()["id"]

    response = client.post(f"/posts/{post_id}/publish-now", headers=camille.headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(issue["field"], issue["code"]) for issue in response.json()["errors"]] == [
        ("body", "too_long"),
        ("thread.1", "too_long"),
    ]
    assert db.scalars(select(Post.status)).all() == [PostStatus.DRAFT]


def test_keeps_each_workspace_to_itself(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    ines = sign_up(client, db, email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = client.post(
        "/posts",
        json={"title": "Atelier Morel", "account_ids": [str(ines.account_id)]},
        headers=ines.headers,
    ).json()["id"]

    listed = client.get("/posts", headers=camille.headers)
    read = client.get(f"/posts/{theirs}", headers=camille.headers)
    changed = client.patch(f"/posts/{theirs}", json={"body": "Piraté."}, headers=camille.headers)
    scheduled = client.post(f"/posts/{theirs}/schedule", headers=camille.headers)
    published = client.post(f"/posts/{theirs}/publish-now", headers=camille.headers)
    deleted = client.delete(f"/posts/{theirs}", headers=camille.headers)
    accounts = client.get("/accounts", headers=camille.headers)
    on_their_account = client.post(
        "/posts", json={"account_ids": [str(ines.account_id)]}, headers=camille.headers
    )

    assert listed.json() == {"items": []}
    for refused in (read, changed, scheduled, published, deleted):
        assert_problem(refused, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert [account["id"] for account in accounts.json()["items"]] == [str(camille.account_id)]
    assert_problem(
        on_their_account, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request"
    )
    kept = client.get("/posts", headers=ines.headers).json()["items"]
    assert [(post["id"], post["body"], post["status"]) for post in kept] == [(theirs, "", "draft")]


def test_lets_a_viewer_read_but_not_write(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    lea = sign_up(client, db, email="lea@maisonlumen.fr", workspace="Brouillon de Léa")
    lea_id = db.scalars(select(User.id).where(User.email == "lea@maisonlumen.fr")).one()
    db.execute(delete(Membership).where(Membership.user_id == lea_id))
    db.add(Membership(workspace_id=camille.workspace_id, user_id=lea_id, role=Role.VIEWER))
    db.commit()
    client.post("/posts", json={"title": "Bonne année 2027"}, headers=camille.headers)

    listed = client.get("/posts", headers=lea.headers)
    created = client.post("/posts", json={}, headers=lea.headers)

    assert [post["title"] for post in listed.json()["items"]] == ["Bonne année 2027"]
    assert_problem(created, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")


def test_sends_a_post_once_its_images_are_described(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    media = Media(
        workspace_id=camille.workspace_id,
        name="Suspension Opaline",
        r2_key=f"{camille.workspace_id}/{uuid.uuid4()}.jpg",
        mime_type="image/jpeg",
        size=2_457_600,
        created_at=START,
    )
    db.add(media)
    db.commit()
    created = client.post(
        "/posts",
        json={
            "body": "Nos suspensions arrivent jeudi.",
            "scheduled_at": "2026-12-04T17:30:00+01:00",
            "account_ids": [str(camille.account_id)],
            "media_ids": [str(media.id)],
        },
        headers=camille.headers,
    )
    post_id = created.json()["id"]

    refused = client.post(f"/posts/{post_id}/schedule", headers=camille.headers)
    client.patch(
        f"/media/{media.id}", json={"alt_text": "Suspension ambrée"}, headers=camille.headers
    )
    scheduled = client.post(f"/posts/{post_id}/schedule", headers=camille.headers)

    assert created.json()["media"][0]["url"] == f"{BASE_URL}/media/files/{media.r2_key}"
    assert_problem(refused, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(issue["field"], issue["code"]) for issue in refused.json()["errors"]] == [
        ("media.0", "no_alt_text")
    ]
    assert scheduled.status_code == HTTPStatus.OK
    assert scheduled.json()["media"][0]["alt_text"] == "Suspension ambrée"


HOLD_SECONDS = 0.3
"""Time that `SlowPublisher` keeps its job, so that a second dispatcher runs meanwhile."""


@dataclass
class SlowPublisher:
    """Connector that takes its time, holding the locks of its job, and counts its calls."""

    requests: list[PublishRequest] = field(default_factory=list)

    async def publish(self, request: PublishRequest) -> PublishedPost:
        self.requests.append(request)
        await anyio.sleep(HOLD_SECONDS)
        return PublishedPost(external_id=f"slow-{request.idempotency_key}")


async def dispatch_once(
    *, engine: Engine, publisher: Publisher, now: datetime = START
) -> DispatchReport:
    """Run the dispatcher once on the test database, at `now`, in its own connection."""
    async_engine = create_database_engine(engine.url.render_as_string(hide_password=False))
    try:
        async with create_session_factory(async_engine)() as session:
            services = DispatchServices(
                jobs=SqlJobs(session),
                publishing=SqlPublishing(session),
                publisher=publisher,
                sender=LoggingEmailSender(),
                clock=FixedClock(current=now),
                unit_of_work=session,
                web_app_url="http://localhost:5173",
            )
            return await dispatch_due_jobs(services=services)
    finally:
        await async_engine.dispose()


async def dispatch_twice_at_once(*, engine: Engine, publisher: Publisher) -> list[DispatchReport]:
    """Run two dispatchers at the same time, as two runs of Cloud Scheduler that overlap."""
    reports: list[DispatchReport] = []

    async def run() -> None:
        reports.append(await dispatch_once(engine=engine, publisher=publisher))

    async with anyio.create_task_group() as group:
        group.start_soon(run)
        group.start_soon(run)
    return reports


def publish_now(client: TestClient, member: Member, *account_ids: uuid.UUID, **values: Any) -> str:
    """Write a post with a thread on these accounts, with some other values, and publish it
    now; return its id."""
    created = client.post(
        "/posts",
        json={
            "body": "Nos suspensions arrivent jeudi.",
            "account_ids": [str(account_id) for account_id in account_ids],
            "thread": ["Étape 2"],
            **values,
        },
        headers=member.headers,
    )
    assert created.status_code == HTTPStatus.CREATED, created.json()
    post_id: str = created.json()["id"]
    response = client.post(f"/posts/{post_id}/publish-now", headers=member.headers)
    assert response.status_code == HTTPStatus.OK
    return post_id


def test_queues_and_publishes_each_target_of_a_post(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = publish_now(client, camille, camille.account_id)
    job = db.scalars(select(Job)).one()
    assert (job.kind, job.workspace_id, job.run_at, job.status) == (
        "publish_target",
        camille.workspace_id,
        START,
        JobStatus.QUEUED,
    )
    assert job.payload == {"post_id": post_id, "account_id": str(camille.account_id)}

    report = anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=SimulatorPublisher()))

    assert report == DispatchReport(done=1)
    db.expire_all()
    target = db.scalars(select(PostTarget)).one()
    assert target.status is TargetStatus.PUBLISHED
    assert target.external_id is not None
    assert target.external_id.startswith("sim-x-")
    assert target.published_at == START
    assert db.scalars(select(Post.status)).one() is PostStatus.PUBLISHED
    assert db.scalars(select(Job.status)).one() is JobStatus.DONE
    read = client.get(f"/posts/{post_id}", headers=camille.headers).json()
    assert (read["status"], read["targets"][0]["status"]) == ("published", "published")


def test_tries_a_refused_target_again_a_minute_later(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    publish_now(client, camille, camille.account_id)
    refusing = SimulatorPublisher(failure_rate=1.0)

    refused = anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=refusing))

    assert refused == DispatchReport(retried=1)
    target = db.scalars(select(PostTarget)).one()
    assert (target.status, target.last_error) == (TargetStatus.PENDING, SIMULATED_REFUSAL)
    job = db.scalars(select(Job)).one()
    assert (job.status, job.attempts, job.run_at) == (
        JobStatus.QUEUED,
        1,
        START + timedelta(minutes=1),
    )

    later = START + timedelta(minutes=1)
    retried = anyio.run(
        lambda: dispatch_once(engine=posts_engine, publisher=SimulatorPublisher(), now=later)
    )

    assert retried == DispatchReport(done=1)
    db.expire_all()
    target = db.scalars(select(PostTarget)).one()
    assert (target.status, target.last_error) == (TargetStatus.PUBLISHED, None)
    assert db.scalars(select(Post.status)).one() is PostStatus.PUBLISHED


def test_two_dispatchers_at_once_publish_a_target_once(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    publish_now(client, camille, camille.account_id)
    publisher = SlowPublisher()

    reports = anyio.run(lambda: dispatch_twice_at_once(engine=posts_engine, publisher=publisher))

    assert sorted(reports, key=lambda report: report.done) == [
        DispatchReport(),
        DispatchReport(done=1),
    ]
    assert len(publisher.requests) == 1
    assert db.scalars(select(Post.status)).one() is PostStatus.PUBLISHED


def test_two_dispatchers_settle_a_post_whose_targets_they_share(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    linkedin = SocialAccount(
        workspace_id=camille.workspace_id,
        network=Network.LINKEDIN,
        display_name="Maison Lumen",
        handle="maison-lumen",
    )
    db.add(linkedin)
    db.commit()
    publish_now(client, camille, camille.account_id, linkedin.id)
    publisher = SlowPublisher()

    reports = anyio.run(lambda: dispatch_twice_at_once(engine=posts_engine, publisher=publisher))

    # Each dispatcher takes one target; the second waits for the post that the first holds,
    # then sees both targets published and publishes the post.
    assert reports == [DispatchReport(done=1), DispatchReport(done=1)]
    assert len(publisher.requests) == 2
    assert set(db.scalars(select(PostTarget.status)).all()) == {TargetStatus.PUBLISHED}
    assert db.scalars(select(Post.status)).one() is PostStatus.PUBLISHED


def dispatch_through_the_route(client: TestClient) -> dict[str, int]:
    """Call `POST /internal/dispatch` as a developer, with the shared secret."""
    response = client.post(
        "/internal/dispatch", headers={"Authorization": f"Bearer {INTERNAL_SECRET}"}
    )
    assert response.status_code == HTTPStatus.OK
    answer: dict[str, int] = response.json()
    return answer


def posts_by_date(db: Session) -> list[Post]:
    """Return the posts of the database, by their planned date."""
    db.expire_all()
    return list(db.scalars(select(Post).order_by(Post.scheduled_at)))


def test_publishes_a_daily_post_through_the_route_then_the_next_day(
    client: TestClient, db: Session
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    media = Media(
        workspace_id=camille.workspace_id,
        name="Suspension Opaline",
        r2_key=f"{camille.workspace_id}/{uuid.uuid4()}.jpg",
        mime_type="image/jpeg",
        size=2_457_600,
        alt_text="Suspension ambrée",
        created_at=START,
    )
    db.add(media)
    db.commit()
    publish_now(
        client,
        camille,
        camille.account_id,
        title="Arrivage du jeudi",
        repeat_rule="daily",
        media_ids=[str(media.id)],
    )

    assert dispatch_through_the_route(client) == {
        "done": 1,
        "skipped": 0,
        "retried": 0,
        "failed": 0,
    }

    published, tomorrow = posts_by_date(db)
    assert published.status is PostStatus.PUBLISHED
    assert (tomorrow.status, tomorrow.scheduled_at, tomorrow.repeat_rule) == (
        PostStatus.SCHEDULED,
        START + timedelta(days=1),
        RepeatRule.DAILY,
    )
    assert (tomorrow.title, tomorrow.body, tomorrow.author_id, tomorrow.workspace_id) == (
        published.title,
        published.body,
        published.author_id,
        camille.workspace_id,
    )
    assert db.scalars(select(ThreadItem.body).where(ThreadItem.post_id == tomorrow.id)).all() == [
        "Étape 2"
    ]
    assert db.scalars(select(PostMedia.media_id).where(PostMedia.post_id == tomorrow.id)).all() == [
        media.id
    ]
    target = db.scalars(select(PostTarget).where(PostTarget.post_id == tomorrow.id)).one()
    assert (target.social_account_id, target.status, target.workspace_id) == (
        camille.account_id,
        TargetStatus.PENDING,
        camille.workspace_id,
    )
    job = db.scalars(select(Job).where(Job.status == JobStatus.QUEUED)).one()
    assert (job.payload, job.run_at, job.workspace_id) == (
        {"post_id": str(tomorrow.id), "account_id": str(camille.account_id)},
        START + timedelta(days=1),
        camille.workspace_id,
    )
    read = client.get(f"/posts/{tomorrow.id}", headers=camille.headers).json()
    assert (read["status"], read["repeat_rule"], read["thread"]) == (
        "scheduled",
        "daily",
        ["Étape 2"],
    )

    clock = client.app.state.resources.clock  # type: ignore[attr-defined]
    clock.advance(timedelta(days=1))
    assert dispatch_through_the_route(client)["done"] == 1

    assert [(post.status, post.scheduled_at) for post in posts_by_date(db)] == [
        (PostStatus.PUBLISHED, START),
        (PostStatus.PUBLISHED, START + timedelta(days=1)),
        (PostStatus.SCHEDULED, START + timedelta(days=2)),
    ]


MARCH_13_2027 = datetime(2027, 3, 13, 15, 0, tzinfo=UTC)
"""10 a.m. in New York and 4 p.m. in Paris, the day before New York goes to summer time."""


@pytest.mark.parametrize(
    ("time_zone", "has_author", "expected"),
    [
        ("America/New_York", True, datetime(2027, 3, 14, 14, 0, tzinfo=UTC)),
        ("Europe/Paris", True, datetime(2027, 3, 14, 15, 0, tzinfo=UTC)),
        ("America/New_York", False, datetime(2027, 3, 14, 15, 0, tzinfo=UTC)),
    ],
    ids=["author in new york", "author in paris", "author gone"],
)
def test_repeats_a_daily_post_at_the_time_of_its_author(
    client: TestClient,
    db: Session,
    posts_engine: Engine,
    time_zone: str,
    has_author: bool,
    expected: datetime,
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = publish_now(client, camille, camille.account_id, repeat_rule="daily")
    author = db.scalars(select(User)).one()
    author.timezone = time_zone
    post = db.get_one(Post, uuid.UUID(post_id))
    post.scheduled_at = MARCH_13_2027
    if not has_author:
        post.author_id = None
    db.commit()

    report = anyio.run(
        lambda: dispatch_once(
            engine=posts_engine, publisher=SimulatorPublisher(), now=MARCH_13_2027
        )
    )

    assert report == DispatchReport(done=1)
    assert [post.scheduled_at for post in posts_by_date(db)] == [MARCH_13_2027, expected]
