"""Tests of the routes of the posts and of the social accounts on Postgres: a whole draft
cycle, its scheduling, its move to another date, its publishing by the dispatcher, the
repetition of a daily post, the return of a post to the drafts and its failure, and the
isolation of the workspaces, which no post nor account crosses."""

import logging
import threading
import uuid
from collections.abc import Awaitable, Callable, Iterator
from dataclasses import dataclass, field, replace
from datetime import UTC, datetime, timedelta
from functools import partial
from http import HTTPStatus
from typing import Any

import anyio
import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy import Engine, create_engine, delete, func, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.engine import create_database_engine, create_session_factory
from fanal.adapters.database.models import (
    Job,
    Media,
    Membership,
    Post,
    PostMedia,
    PostTarget,
    Review,
    SocialAccount,
    Submission,
    ThreadItem,
    User,
)
from fanal.adapters.database.repositories.accounts import SqlAccountRepository, SqlEmailAccounts
from fanal.adapters.database.repositories.jobs import SqlJobs
from fanal.adapters.database.repositories.posts import SqlPostRepository
from fanal.adapters.database.repositories.publishing import SqlPublishing
from fanal.adapters.email.logging_sender import LoggingEmailSender
from fanal.adapters.publishers.simulator import SIMULATED_REFUSAL_WHILE_RETRYING, SimulatorPublisher
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.application.auth.ports import AccessClaims
from fanal.application.jobs.dispatch import DispatchReport, dispatch_due_jobs
from fanal.application.jobs.services import DispatchServices
from fanal.application.media.ports import MediaFiles
from fanal.application.posts.move_post import move_post
from fanal.application.posts.ports import PostServices
from fanal.application.publishing.ports import (
    PublishedPost,
    Publisher,
    PublishError,
    PublishRequest,
)
from fanal.domain.jobs import JobStatus
from fanal.domain.posts import PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.adapters.security.scheduler_keys import INTERNAL_SECRET
from tests.api.posts.utils import utc_text
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, START, FixedClock
from tests.application.emails.text_reading import read_text
from tests.application.jobs.fakes import RecordingMediaFiles
from tests.application.publishing.fakes import RecordingPublisher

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


def sign_up(
    client: TestClient, db: Session, *, email: str, workspace: str, name: str = "Camille Roux"
) -> Member:
    """Sign up the admin of a new workspace, and connect an X account to the workspace."""
    response = client.post(
        "/auth/signup",
        json={
            "name": name,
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
    listed = [
        (account["network"], account["status"], account["scheduled"])
        for account in accounts.json()["items"]
    ]
    assert listed == [("x", "connected", 2)]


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


CALENDAR_PERIOD = {"from": "2030-11-30T23:00:00Z", "to": "2031-01-04T23:00:00Z"}
"""Grid of December 2030 in Paris, from Monday 1 December to Monday 5 January at midnight."""


def test_lists_the_posts_of_a_period_on_their_networks(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    facebook = add_facebook(db, camille)
    for title, scheduled_at, account_id in (
        ("Lundi 1er", "2030-11-30T23:00:00Z", camille.account_id),
        ("Noël", "2030-12-25T09:00:00Z", facebook),
        ("Lundi 5", "2031-01-04T23:00:00Z", camille.account_id),
        ("Sans date", None, facebook),
    ):
        created = client.post(
            "/posts",
            json={"title": title, "scheduled_at": scheduled_at, "account_ids": [str(account_id)]},
            headers=camille.headers,
        )
        assert created.status_code == HTTPStatus.CREATED
    client.post(f"/posts/{created.json()['id']}/schedule", headers=camille.headers)

    month = client.get("/calendar", params=CALENDAR_PERIOD, headers=camille.headers)
    on_facebook = client.get(
        "/calendar", params={**CALENDAR_PERIOD, "networks": "facebook"}, headers=camille.headers
    )

    assert [(post["title"], post["status"]) for post in month.json()["items"]] == [
        ("Lundi 1er", "draft"),
        ("Noël", "draft"),
    ]
    assert [post["title"] for post in on_facebook.json()["items"]] == ["Noël"]


def test_keeps_each_workspace_to_itself(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    ines = sign_up(client, db, email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = client.post(
        "/posts",
        json={
            "title": "Atelier Morel",
            "body": "#ceramique",
            "thread": ["Et la #poterie"],
            "account_ids": [str(ines.account_id)],
        },
        headers=ines.headers,
    ).json()["id"]

    listed = client.get("/posts", headers=camille.headers)
    read = client.get(f"/posts/{theirs}", headers=camille.headers)
    changed = client.patch(f"/posts/{theirs}", json={"body": "Piraté."}, headers=camille.headers)
    scheduled = client.post(f"/posts/{theirs}/schedule", headers=camille.headers)
    published = client.post(f"/posts/{theirs}/publish-now", headers=camille.headers)
    deleted = client.delete(f"/posts/{theirs}", headers=camille.headers)
    accounts = client.get("/accounts", headers=camille.headers)
    hashtags = client.get("/hashtags", headers=camille.headers)
    calendar = client.get("/calendar", params=CALENDAR_PERIOD, headers=camille.headers)
    on_their_account = client.post(
        "/posts", json={"account_ids": [str(ines.account_id)]}, headers=camille.headers
    )

    assert listed.json() == {"items": []}
    for refused in (read, changed, scheduled, published, deleted):
        assert_problem(refused, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert [account["id"] for account in accounts.json()["items"]] == [str(camille.account_id)]
    assert hashtags.json() == {"items": []}
    assert calendar.json() == {"items": []}
    assert_problem(
        on_their_account, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request"
    )
    kept = client.get("/posts", headers=ines.headers).json()["items"]
    assert [(post["id"], post["body"], post["status"]) for post in kept] == [
        (theirs, "#ceramique", "draft")
    ]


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


def join_with_review(client: TestClient, db: Session, *, admin: Member) -> Member:
    """Sign up Hugo Martin, then move him to the workspace of `admin` as an editor whose posts go
    through a review."""
    hugo = sign_up(
        client, db, email="hugo@maisonlumen.fr", workspace="Brouillon de Hugo", name="Hugo Martin"
    )
    hugo_id = db.scalars(select(User.id).where(User.email == "hugo@maisonlumen.fr")).one()
    db.execute(delete(Membership).where(Membership.user_id == hugo_id))
    db.add(
        Membership(
            workspace_id=admin.workspace_id,
            user_id=hugo_id,
            role=Role.EDITOR,
            requires_review=True,
        )
    )
    db.commit()
    return hugo


def test_cancels_a_decision_which_puts_the_post_back_to_review(
    client: TestClient, db: Session
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    hugo = join_with_review(client, db, admin=camille)
    nina = sign_up(client, db, email="nina@atelier-nord.fr", workspace="Atelier Nord")
    clock = client.app.state.resources.clock  # type: ignore[attr-defined]
    post_id = client.post(
        "/posts",
        json={
            "body": "Nos suspensions arrivent jeudi.",
            "scheduled_at": "2026-12-04T17:30:00+01:00",
            "account_ids": [str(camille.account_id)],
        },
        headers=hugo.headers,
    ).json()["id"]
    client.post(f"/posts/{post_id}/submit", headers=hugo.headers)
    clock.advance(timedelta(minutes=1))
    client.post(f"/posts/{post_id}/approve", headers=camille.headers)
    queued_before = sorted(db.scalars(select(Job.kind)).all())
    clock.advance(timedelta(minutes=1))

    hidden = client.post(f"/posts/{post_id}/cancel-decision", headers=nina.headers)
    cancelled = client.post(f"/posts/{post_id}/cancel-decision", headers=camille.headers)
    history = client.get(f"/posts/{post_id}/history", headers=hugo.headers).json()["items"]
    queued_after = db.scalars(select(Job.kind)).all()
    again = client.post(f"/posts/{post_id}/cancel-decision", headers=camille.headers)
    clock.advance(timedelta(minutes=1))
    sent_back = client.post(
        f"/posts/{post_id}/request-changes",
        json={"comment": "Ajoutez le prix."},
        headers=camille.headers,
    )
    clock.advance(timedelta(minutes=1))
    cancelled_request = client.post(f"/posts/{post_id}/cancel-decision", headers=camille.headers)

    assert_problem(hidden, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert queued_before == ["publish_target", "send_email"]
    assert cancelled.status_code == HTTPStatus.OK
    assert (cancelled.json()["status"], cancelled.json()["scheduled_at"]) == (
        "pending_review",
        "2026-12-04T16:30:00Z",
    )
    assert [event["kind"] for event in history] == ["submitted", "created"]
    assert queued_after == []
    assert_problem(again, status=HTTPStatus.CONFLICT, code="decision-not-cancellable")
    assert sent_back.json()["status"] == "changes_requested"
    assert cancelled_request.json()["status"] == "pending_review"
    assert db.scalars(select(Job.kind)).all() == []
    reviews = db.scalar(select(func.count()).select_from(Review))
    assert reviews == 0


def test_reviews_the_post_of_an_editor_before_it_goes_out(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    hugo = join_with_review(client, db, admin=camille)
    nina = sign_up(client, db, email="nina@atelier-nord.fr", workspace="Atelier Nord")
    hugo_id = db.scalars(select(User.id).where(User.email == "hugo@maisonlumen.fr")).one()
    clock = client.app.state.resources.clock  # type: ignore[attr-defined]
    post_id = client.post(
        "/posts",
        json={
            "title": "Nouvelles suspensions",
            "body": "Nos suspensions arrivent jeudi.",
            "scheduled_at": "2026-12-04T17:30:00+01:00",
            "account_ids": [str(camille.account_id)],
        },
        headers=hugo.headers,
    ).json()["id"]

    scheduled = client.post(f"/posts/{post_id}/schedule", headers=hugo.headers)
    clock.advance(timedelta(minutes=1))
    submitted = client.post(f"/posts/{post_id}/submit", headers=hugo.headers)
    clock.advance(timedelta(minutes=1))
    sent_back = client.post(
        f"/posts/{post_id}/request-changes",
        json={"comment": "Ajoutez le prix."},
        headers=camille.headers,
    )
    clock.advance(timedelta(minutes=1))
    client.post(f"/posts/{post_id}/submit", headers=hugo.headers)
    clock.advance(timedelta(minutes=1))
    approved = client.post(
        f"/posts/{post_id}/approve", headers=camille.headers, json={"comment": " Parfait. "}
    )
    history = client.get(f"/posts/{post_id}/history", headers=hugo.headers)
    hidden = [
        client.get(f"/posts/{post_id}/history", headers=nina.headers),
        client.post(f"/posts/{post_id}/approve", headers=nina.headers),
    ]

    assert_problem(scheduled, status=HTTPStatus.FORBIDDEN, code="review-required")
    assert submitted.json()["status"] == "pending_review"
    assert sent_back.json()["status"] == "changes_requested"
    assert (approved.json()["status"], approved.json()["scheduled_at"]) == (
        "scheduled",
        "2026-12-04T16:30:00Z",
    )
    assert [
        (event["kind"], event["member"]["name"], event["at"], event["comment"])
        for event in history.json()["items"]
    ] == [
        ("approved", "Camille Roux", utc_text(START + timedelta(minutes=4)), "Parfait."),
        ("submitted", "Hugo Martin", utc_text(START + timedelta(minutes=3)), None),
        (
            "changes_requested",
            "Camille Roux",
            utc_text(START + timedelta(minutes=2)),
            "Ajoutez le prix.",
        ),
        ("submitted", "Hugo Martin", utc_text(START + timedelta(minutes=1)), None),
        ("created", "Hugo Martin", utc_text(START), None),
    ]
    for refused in hidden:
        assert_problem(refused, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    emails = db.scalars(select(Job.payload).where(Job.kind == "send_email")).all()
    assert [(email["template"], email["to"]) for email in emails] == [
        ("changes_requested", "hugo@maisonlumen.fr"),
        ("post_approved", "hugo@maisonlumen.fr"),
    ]
    assert [job.kind for job in db.scalars(select(Job).where(Job.kind != "send_email"))] == [
        "publish_target"
    ]

    db.execute(delete(User).where(User.id == hugo_id))
    db.commit()
    left = client.get(f"/posts/{post_id}/history", headers=camille.headers).json()["items"]

    camille_id = db.scalars(select(User.id).where(User.email == "camille@maisonlumen.fr")).one()
    reviewer = {"id": str(camille_id), "name": "Camille Roux"}
    assert [event["member"] for event in left] == [reviewer, None, reviewer, None, None]
    assert len(db.scalars(select(Submission.id)).all()) == 2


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
    *,
    engine: Engine,
    publisher: Publisher,
    now: datetime = START,
    media_files: MediaFiles | None = None,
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
                accounts=SqlEmailAccounts(session),
                media_files=media_files or RecordingMediaFiles(),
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


def test_publishes_a_text_signed_by_its_account_within_the_limit_of_its_network(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    signature = {"signature": "  Maison Lumen \n"}
    signed = client.patch(
        f"/accounts/{camille.account_id}", json=signature, headers=camille.headers
    )
    assert signed.status_code == HTTPStatus.OK, signed.json()
    created = client.post(
        "/posts",
        json={"body": "a" * 267, "account_ids": [str(camille.account_id)]},
        headers=camille.headers,
    )
    post_id = created.json()["id"]

    too_long = client.post(f"/posts/{post_id}/publish-now", headers=camille.headers)

    assert_problem(too_long, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(issue["field"], issue["code"]) for issue in too_long.json()["errors"]] == [
        ("body", "too_long")
    ]
    client.patch(f"/posts/{post_id}", json={"body": "a" * 266}, headers=camille.headers)
    sent = client.post(f"/posts/{post_id}/publish-now", headers=camille.headers)
    assert sent.status_code == HTTPStatus.OK, sent.json()
    publisher = RecordingPublisher()

    anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=publisher))

    assert [request.body for request in publisher.requests] == ["a" * 266 + "\n\nMaison Lumen"]


def test_tries_a_refused_target_again_a_minute_later(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    publish_now(client, camille, camille.account_id)
    refusing = SimulatorPublisher(failure_rate=1.0)

    refused = anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=refusing))

    assert refused == DispatchReport(retried=1)
    target = db.scalars(select(PostTarget)).one()
    assert (target.status, target.last_error) == (
        TargetStatus.PENDING,
        SIMULATED_REFUSAL_WHILE_RETRYING,
    )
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


def test_fails_a_try_on_an_expired_account_until_it_is_reconnected(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    account = db.get_one(SocialAccount, camille.account_id)
    account.expires_at = START
    db.commit()
    publish_now(client, camille, camille.account_id)
    publisher = SlowPublisher()

    refused = anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=publisher))

    assert refused == DispatchReport(retried=1)
    assert publisher.requests == []
    target = db.scalars(select(PostTarget)).one()
    assert (target.status, target.last_error) == (
        TargetStatus.PENDING,
        "La connexion à X a expiré\u00a0: reconnectez le compte dans Fanal pour publier.",
    )

    # Saved as expired, the account still refuses the post whatever the end of its token.
    account.status, account.expires_at = AccountStatus.EXPIRED, START + timedelta(days=60)
    db.commit()
    later = START + timedelta(minutes=1)
    flagged = anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=publisher, now=later))

    assert flagged == DispatchReport(retried=1)
    assert publisher.requests == []

    account.status = AccountStatus.CONNECTED
    db.commit()
    reconnected_at = later + timedelta(minutes=5)
    retried = anyio.run(
        lambda: dispatch_once(engine=posts_engine, publisher=publisher, now=reconnected_at)
    )

    assert retried == DispatchReport(done=1)
    assert len(publisher.requests) == 1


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

NEW_YORK_MARCH_14, NEW_YORK_MARCH_15 = (
    datetime(2027, 3, day, 14, 0, tzinfo=UTC) for day in (14, 15)
)
"""10 a.m. in New York on the two next days, in summer time."""

PARIS_MARCH_14, PARIS_MARCH_15 = (datetime(2027, 3, day, 15, 0, tzinfo=UTC) for day in (14, 15))
"""4 p.m. in Paris on the same days, still in winter time."""


@pytest.mark.parametrize(
    ("author_zone", "post_zone", "expected"),
    [
        ("America/New_York", None, [NEW_YORK_MARCH_14, NEW_YORK_MARCH_15]),
        ("Europe/Paris", None, [PARIS_MARCH_14, PARIS_MARCH_15]),
        ("America/New_York", "Europe/Paris", [NEW_YORK_MARCH_14, NEW_YORK_MARCH_15]),
        (None, "America/New_York", [NEW_YORK_MARCH_14, NEW_YORK_MARCH_15]),
        (None, None, [PARIS_MARCH_14, PARIS_MARCH_15]),
    ],
    ids=[
        "author in new york",
        "author in paris",
        "author who moved",
        "author gone from new york",
        "author gone without a zone",
    ],
)
def test_repeats_a_daily_post_at_the_time_of_its_author(
    client: TestClient,
    db: Session,
    posts_engine: Engine,
    author_zone: str | None,
    post_zone: str | None,
    expected: list[datetime],
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = publish_now(client, camille, camille.account_id, repeat_rule="daily")
    post = db.get_one(Post, uuid.UUID(post_id))
    post.scheduled_at = MARCH_13_2027
    post.time_zone = post_zone
    if author_zone is None:
        post.author_id = None
    else:
        db.scalars(select(User)).one().timezone = author_zone
    db.commit()

    # The next post of the first day is itself repeated on the second one.
    for now in (MARCH_13_2027, expected[0]):
        report = anyio.run(
            partial(dispatch_once, engine=posts_engine, publisher=SimulatorPublisher(), now=now)
        )
        assert report == DispatchReport(done=1)

    db.expire_all()
    assert [post.scheduled_at for post in posts_by_date(db)] == [MARCH_13_2027, *expected]


@dataclass
class RefusingPublisher:
    """Connector that refuses the networks of `refusing`, publishes on the others, and keeps
    each request."""

    refusing: set[Network]
    requests: list[PublishRequest] = field(default_factory=list)

    async def publish(self, request: PublishRequest) -> PublishedPost:
        self.requests.append(request)
        if request.network in self.refusing:
            raise PublishError(f"{request.network.value} a refusé la publication.")
        return PublishedPost(external_id=f"ok-{request.idempotency_key}")


TRY_TIMES = [START + timedelta(minutes=minutes) for minutes in (0, 1, 6, 21, 36)]
"""Times of the five tries of a target that its network keeps refusing."""

AFTER_THE_TRIES = TRY_TIMES[-1] + timedelta(minutes=5)
"""A time after the last try, when the team acts on the failure."""

X_REFUSAL = "x a refusé la publication."
"""Answer of X in `RefusingPublisher`."""


def add_facebook(db: Session, member: Member) -> uuid.UUID:
    """Connect a Facebook account to the workspace of a member, and return its id."""
    account = SocialAccount(
        workspace_id=member.workspace_id,
        network=Network.FACEBOOK,
        display_name="Maison Lumen",
        handle="maisonlumen",
    )
    db.add(account)
    db.commit()
    return account.id


TargetTries = tuple[str, str, datetime | None, str | None, int, datetime | None, datetime | None]
"""Network, status, time of publication, answer of the network, tries, first and last try."""


def tries_of(target: dict[str, Any]) -> TargetTries:
    """Return how the publishing went on a target of a post that the API answers."""

    def moment(value: str | None) -> datetime | None:
        return None if value is None else datetime.fromisoformat(value)

    return (
        target["network"],
        target["status"],
        moment(target["published_at"]),
        target["network_answer"],
        target["attempts"],
        moment(target["first_attempt_at"]),
        moment(target["last_attempt_at"]),
    )


def dispatch_at_each_try(*, engine: Engine, publisher: Publisher) -> list[DispatchReport]:
    """Run the dispatcher at the time of each of the five tries."""
    return [
        anyio.run(partial(dispatch_once, engine=engine, publisher=publisher, now=now))
        for now in TRY_TIMES
    ]


def test_cancels_a_scheduled_post_and_its_queued_jobs(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    ines = sign_up(client, db, email="ines@atelier-morel.fr", workspace="Atelier Morel")
    cancelled = publish_now(client, camille, camille.account_id)
    kept = publish_now(client, camille, camille.account_id)

    for route in ("unschedule", "retry"):
        hidden = client.post(f"/posts/{cancelled}/{route}", headers=ines.headers)
        assert_problem(hidden, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    response = client.post(f"/posts/{cancelled}/unschedule", headers=camille.headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "draft"
    assert [job.payload["post_id"] for job in db.scalars(select(Job))] == [kept]

    report = anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=SimulatorPublisher()))

    assert report == DispatchReport(done=1)
    db.expire_all()
    rows = db.execute(select(Post.id, Post.status)).all()
    assert {row.id: row.status for row in rows} == {
        uuid.UUID(cancelled): PostStatus.DRAFT,
        uuid.UUID(kept): PostStatus.PUBLISHED,
    }
    again = client.post(f"/posts/{kept}/unschedule", headers=camille.headers)
    assert_problem(again, status=HTTPStatus.CONFLICT, code="post-not-unschedulable")


def test_tells_the_author_then_sends_again_where_it_failed(
    client: TestClient, db: Session, posts_engine: Engine, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.INFO, logger="fanal.adapters.email.logging_sender")
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    facebook_id = add_facebook(db, camille)
    post_id = publish_now(
        client, camille, camille.account_id, facebook_id, title="Arrivage du jeudi"
    )
    publisher = RefusingPublisher(refusing={Network.X})

    reports = dispatch_at_each_try(engine=posts_engine, publisher=publisher)

    assert reports[0] == DispatchReport(done=1, retried=1)
    assert reports[-1] == DispatchReport(done=1, failed=1)
    assert db.scalars(select(Post.status)).one() is PostStatus.FAILED
    email = db.scalars(select(Job).where(Job.kind == "send_email")).one()
    assert (email.status, email.workspace_id, email.payload) == (
        JobStatus.DONE,
        camille.workspace_id,
        {"template": "publish_failed"},
    )
    assert "Subject: Votre publication n’est pas partie sur X" in caplog.text
    assert "publier « Arrivage du jeudi » sur X, malgré 5 tentatives." in read_text(caplog.text)
    assert f"http://localhost:5173/publier/{post_id}" in caplog.text
    failed = client.get(f"/posts/{post_id}", headers=camille.headers).json()
    assert [tries_of(target) for target in failed["targets"]] == [
        ("facebook", "published", START, None, 1, START, START),
        ("x", "failed", None, X_REFUSAL, 5, TRY_TIMES[0], TRY_TIMES[-1]),
    ]

    response = client.post(f"/posts/{post_id}/retry", headers=camille.headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "scheduled"
    assert [tries_of(target) for target in response.json()["targets"]] == [
        ("facebook", "published", START, None, 1, START, START),
        ("x", "pending", None, X_REFUSAL, 0, None, None),
    ]
    db.expire_all()
    targets = db.execute(
        select(PostTarget.social_account_id, PostTarget.status, PostTarget.last_error)
    )
    assert {account: (status, error) for account, status, error in targets} == {
        facebook_id: (TargetStatus.PUBLISHED, None),
        camille.account_id: (TargetStatus.PENDING, X_REFUSAL),
    }
    queued = db.scalars(select(Job).where(Job.status == JobStatus.QUEUED)).one()
    assert (queued.payload, queued.run_at, queued.workspace_id) == (
        {"post_id": post_id, "account_id": str(camille.account_id)},
        START,
        camille.workspace_id,
    )

    publisher.refusing.clear()
    report = anyio.run(
        partial(dispatch_once, engine=posts_engine, publisher=publisher, now=AFTER_THE_TRIES)
    )

    assert report == DispatchReport(done=1)
    db.expire_all()
    assert db.scalars(select(Post.status)).one() is PostStatus.PUBLISHED
    assert [request.network for request in publisher.requests].count(Network.FACEBOOK) == 1
    assert len(db.scalars(select(Job).where(Job.kind == "send_email")).all()) == 1
    published = client.get(f"/posts/{post_id}", headers=camille.headers).json()
    assert tries_of(published["targets"][1]) == (
        "x",
        "published",
        AFTER_THE_TRIES,
        None,
        1,
        AFTER_THE_TRIES,
        AFTER_THE_TRIES,
    )


def test_starts_the_tries_over_when_a_post_goes_back_to_the_drafts(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    facebook_id = add_facebook(db, camille)
    post_id = publish_now(client, camille, camille.account_id, facebook_id)
    publisher = RefusingPublisher(refusing={Network.X})
    anyio.run(partial(dispatch_once, engine=posts_engine, publisher=publisher, now=START))
    tried = client.get(f"/posts/{post_id}", headers=camille.headers).json()

    draft = client.post(f"/posts/{post_id}/unschedule", headers=camille.headers).json()

    assert [tries_of(target) for target in tried["targets"]] == [
        ("facebook", "published", START, None, 1, START, START),
        ("x", "pending", None, X_REFUSAL, 1, START, START),
    ]
    assert [tries_of(target) for target in draft["targets"]] == [
        ("facebook", "published", START, None, 1, START, START),
        ("x", "pending", None, X_REFUSAL, 0, None, None),
    ]


def test_changes_a_failed_post_then_sends_it_where_it_failed(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    facebook_id = add_facebook(db, camille)
    post_id = publish_now(client, camille, camille.account_id, facebook_id)
    dispatch_at_each_try(engine=posts_engine, publisher=RefusingPublisher(refusing={Network.X}))

    draft = client.post(f"/posts/{post_id}/unschedule", headers=camille.headers)
    changed = client.patch(
        f"/posts/{post_id}",
        json={"body": "Nos suspensions arrivent vendredi."},
        headers=camille.headers,
    )
    sent = client.post(f"/posts/{post_id}/publish-now", headers=camille.headers)

    assert draft.json()["status"] == "draft"
    assert [tries_of(target)[:5] for target in draft.json()["targets"]] == [
        ("facebook", "published", START, None, 1),
        ("x", "pending", None, X_REFUSAL, 0),
    ]
    assert changed.status_code == HTTPStatus.OK
    assert sent.status_code == HTTPStatus.OK
    publisher = RefusingPublisher(refusing=set())

    report = anyio.run(
        partial(dispatch_once, engine=posts_engine, publisher=publisher, now=AFTER_THE_TRIES)
    )

    assert report == DispatchReport(done=1, skipped=1)
    assert [(request.network, request.body) for request in publisher.requests] == [
        (Network.X, "Nos suspensions arrivent vendredi.")
    ]
    db.expire_all()
    assert db.scalars(select(Post.status)).one() is PostStatus.PUBLISHED


def test_counts_the_hashtags_of_the_texts_and_threads(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    for values in (
        {"body": "Arrivage #artisanat #luminaire"},
        {"body": "Ouvert samedi", "thread": ["Sans hashtag", "#Artisanat et #faitmain"]},
        {"body": "#artisanat 100 % fait main"},
        {"body": "Rien à compter", "thread": ["Toujours rien"]},
    ):
        created = client.post("/posts", json=values, headers=camille.headers)
        assert created.status_code == HTTPStatus.CREATED

    response = client.get("/hashtags", params={"limit": 2}, headers=camille.headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "items": [{"tag": "#artisanat", "uses": 3}, {"tag": "#faitmain", "uses": 1}]
    }


def test_searches_the_accounts_to_mention(client: TestClient, db: Session) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")

    response = client.get("/mentions", params={"q": "verriers"}, headers=camille.headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "items": [{"name": "Atelier des Verriers", "handle": "@atelierverriers", "network": "x"}]
    }


PLANNED = START + timedelta(days=1)
"""Planned date of the scheduled posts that move."""

NEW_DATE = START + timedelta(days=3, hours=2)
"""Date that they move to."""


def schedule_on(client: TestClient, member: Member, *account_ids: uuid.UUID, **values: Any) -> str:
    """Schedule a post of a member for `PLANNED` on these accounts, and return its id."""
    created = client.post(
        "/posts",
        json={
            "body": "Nos suspensions arrivent jeudi.",
            "scheduled_at": utc_text(PLANNED),
            "account_ids": [str(account_id) for account_id in account_ids],
            **values,
        },
        headers=member.headers,
    )
    post_id: str = created.json()["id"]
    response = client.post(f"/posts/{post_id}/schedule", headers=member.headers)
    assert response.status_code == HTTPStatus.OK, response.json()
    return post_id


def move_body(*, to: datetime = NEW_DATE, seen: datetime = PLANNED) -> dict[str, str]:
    """Return the body of a move."""
    return {"scheduled_at": utc_text(to), "seen_scheduled_at": utc_text(seen)}


def dates_of(db: Session) -> tuple[set[datetime | None], set[datetime]]:
    """Return the planned dates of the posts and the due times of the queued jobs."""
    db.expire_all()
    queued = select(Job.run_at).where(Job.status == JobStatus.QUEUED)
    return set(db.scalars(select(Post.scheduled_at))), set(db.scalars(queued))


def test_moves_a_scheduled_post_with_the_job_of_each_account(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    ines = sign_up(client, db, email="ines@atelier-morel.fr", workspace="Atelier Morel")
    facebook = add_facebook(db, camille)
    post_id = schedule_on(client, camille, camille.account_id, facebook)
    publisher = RefusingPublisher(refusing=set())

    hidden = client.post(f"/posts/{post_id}/move", json=move_body(), headers=ines.headers)
    before = dates_of(db)
    moved = client.post(f"/posts/{post_id}/move", json=move_body(), headers=camille.headers)
    after = dates_of(db)
    at_the_former_date = anyio.run(
        lambda: dispatch_once(engine=posts_engine, publisher=publisher, now=PLANNED)
    )
    at_the_new_date = anyio.run(
        lambda: dispatch_once(engine=posts_engine, publisher=publisher, now=NEW_DATE)
    )
    later = anyio.run(
        lambda: dispatch_once(
            engine=posts_engine, publisher=publisher, now=NEW_DATE + timedelta(days=1)
        )
    )

    assert_problem(hidden, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert before == ({PLANNED}, {PLANNED})
    assert moved.status_code == HTTPStatus.OK
    body = moved.json()
    assert (body["status"], body["scheduled_at"]) == ("scheduled", utc_text(NEW_DATE))
    assert after == ({NEW_DATE}, {NEW_DATE})
    assert at_the_former_date == DispatchReport()
    assert at_the_new_date == DispatchReport(done=2)
    assert later == DispatchReport()
    assert sorted(request.network for request in publisher.requests) == [
        Network.FACEBOOK,
        Network.X,
    ]


@dataclass
class SignallingPublisher:
    """Connector that tells when it is called, then keeps its job for `HOLD_SECONDS`."""

    called: threading.Event = field(default_factory=threading.Event)
    requests: list[PublishRequest] = field(default_factory=list)

    async def publish(self, request: PublishRequest) -> PublishedPost:
        self.requests.append(request)
        self.called.set()
        await anyio.sleep(HOLD_SECONDS)
        return PublishedPost(external_id=f"slow-{request.idempotency_key}")


def test_refuses_a_move_while_the_dispatcher_publishes(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = schedule_on(client, camille, camille.account_id)
    publisher = SignallingPublisher()
    dispatcher = threading.Thread(
        target=lambda: anyio.run(
            lambda: dispatch_once(engine=posts_engine, publisher=publisher, now=PLANNED)
        )
    )

    dispatcher.start()
    assert publisher.called.wait(timeout=10)
    refused = client.post(f"/posts/{post_id}/move", json=move_body(), headers=camille.headers)
    dispatcher.join(timeout=10)

    assert_problem(refused, status=HTTPStatus.CONFLICT, code="post-already-sent")
    assert dates_of(db) == ({PLANNED}, set())
    assert db.scalars(select(Post.status)).one() is PostStatus.PUBLISHED
    assert len(publisher.requests) == 1


def test_refuses_a_move_once_the_dispatcher_took_one_job(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    facebook = add_facebook(db, camille)
    post_id = schedule_on(client, camille, camille.account_id, facebook)
    publisher = RefusingPublisher(refusing=set())

    # The dispatcher locks a job before its post: the move comes between the two.
    with Session(posts_engine) as dispatcher:
        dispatcher.scalars(select(Job).limit(1).with_for_update()).one()
        refused = client.post(f"/posts/{post_id}/move", json=move_body(), headers=camille.headers)
    dates = dates_of(db)
    report = anyio.run(lambda: dispatch_once(engine=posts_engine, publisher=publisher, now=PLANNED))

    assert_problem(refused, status=HTTPStatus.CONFLICT, code="post-already-sent")
    assert dates == ({PLANNED}, {PLANNED})
    assert report == DispatchReport(done=2)
    assert len(publisher.requests) == 2


@dataclass(frozen=True)
class CommitAfter:
    """Unit of work that does something else just before it commits."""

    commit_now: Callable[[], Awaitable[None]]
    before: Callable[[], Awaitable[None]]

    async def commit(self) -> None:
        await self.before()
        await self.commit_now()


async def move_with(
    *,
    engine: Engine,
    user_id: uuid.UUID,
    post_id: str,
    before_commit: Callable[[], Awaitable[None]],
) -> None:
    """Move a post in its own connection, doing something else just before the commit."""
    async_engine = create_database_engine(engine.url.render_as_string(hide_password=False))
    try:
        async with create_session_factory(async_engine)() as session:
            await move_post(
                caller=AccessClaims(user_id=user_id, session_id=uuid.uuid4()),
                post_id=uuid.UUID(post_id),
                scheduled_at=NEW_DATE,
                seen_scheduled_at=PLANNED,
                services=PostServices(
                    posts=SqlPostRepository(session),
                    members=SqlAccountRepository(session),
                    jobs=SqlJobs(session),
                    clock=FixedClock(),
                    unit_of_work=CommitAfter(commit_now=session.commit, before=before_commit),
                ),
            )
    finally:
        await async_engine.dispose()


def test_leaves_nothing_to_a_dispatcher_that_runs_during_a_move(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = schedule_on(client, camille, camille.account_id)
    user_id = db.scalars(select(User.id)).one()
    publisher = RefusingPublisher(refusing=set())
    reports: list[DispatchReport] = []

    async def dispatch_at_the_former_date() -> None:
        reports.append(await dispatch_once(engine=posts_engine, publisher=publisher, now=PLANNED))

    anyio.run(
        lambda: move_with(
            engine=posts_engine,
            user_id=user_id,
            post_id=post_id,
            before_commit=dispatch_at_the_former_date,
        )
    )

    assert reports == [DispatchReport()]
    assert publisher.requests == []
    assert dates_of(db) == ({NEW_DATE}, {NEW_DATE})


def test_keeps_the_former_date_when_a_step_fails(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = schedule_on(client, camille, camille.account_id, add_facebook(db, camille))
    user_id = db.scalars(select(User.id)).one()

    async def fail() -> None:
        raise ConnectionError("The connection to the database is lost.")

    with pytest.raises(ConnectionError):
        anyio.run(
            lambda: move_with(
                engine=posts_engine, user_id=user_id, post_id=post_id, before_commit=fail
            )
        )

    assert dates_of(db) == ({PLANNED}, {PLANNED})


def test_repeats_a_moved_daily_post_at_its_new_time(
    client: TestClient, db: Session, posts_engine: Engine
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    post_id = schedule_on(client, camille, camille.account_id, repeat_rule="daily")

    moved = client.post(f"/posts/{post_id}/move", json=move_body(), headers=camille.headers)
    report = anyio.run(
        lambda: dispatch_once(engine=posts_engine, publisher=SimulatorPublisher(), now=NEW_DATE)
    )

    assert moved.json()["repeat_rule"] == "daily"
    assert report == DispatchReport(done=1)
    next_date = NEW_DATE + timedelta(days=1)
    assert [post.scheduled_at for post in posts_by_date(db)] == [NEW_DATE, next_date]
    assert dates_of(db)[1] == {next_date}


def test_ends_the_cancellation_of_an_approval_even_once_moved_back(
    client: TestClient, db: Session
) -> None:
    camille = sign_up(client, db, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    hugo = join_with_review(client, db, admin=camille)
    clock = client.app.state.resources.clock  # type: ignore[attr-defined]
    post_id = client.post(
        "/posts",
        json={
            "body": "Nos suspensions arrivent jeudi.",
            "scheduled_at": utc_text(PLANNED),
            "account_ids": [str(camille.account_id)],
        },
        headers=hugo.headers,
    ).json()["id"]
    client.post(f"/posts/{post_id}/submit", headers=hugo.headers)
    clock.advance(timedelta(minutes=1))
    client.post(f"/posts/{post_id}/approve", headers=camille.headers)

    def can_cancel() -> bool:
        history = client.get(f"/posts/{post_id}/history", headers=camille.headers).json()
        return bool(history["can_cancel_decision"])

    once_approved = can_cancel()
    refused = client.post(f"/posts/{post_id}/move", json=move_body(), headers=hugo.headers)
    clock.advance(timedelta(minutes=1))
    client.post(f"/posts/{post_id}/move", json=move_body(), headers=camille.headers)
    once_moved = can_cancel()
    clock.advance(timedelta(minutes=1))
    back = client.post(
        f"/posts/{post_id}/move",
        json=move_body(to=PLANNED, seen=NEW_DATE),
        headers=camille.headers,
    )

    assert_problem(refused, status=HTTPStatus.FORBIDDEN, code="post-move-review-required")
    assert back.json()["scheduled_at"] == utc_text(PLANNED)
    assert (once_approved, once_moved, can_cancel()) == (True, False, False)
