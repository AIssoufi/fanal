"""Tests of the deletion of an account on Postgres: what is left of a person in the whole database,
what a team keeps, what an empty workspace takes with it, and what happens at the same moment, in
another request or in the dispatcher."""

import threading
import time
import uuid
from collections.abc import Callable, Iterator
from dataclasses import dataclass, field, replace
from datetime import UTC, datetime, timedelta
from functools import partial
from http import HTTPStatus

import anyio
import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from httpx2 import Response
from pydantic import SecretStr
from sqlalchemy import Engine, create_engine, func, select, text, update
from sqlalchemy.orm import Session

from fanal.adapters.database.base import Base
from fanal.adapters.database.models import (
    AccountDeletionProof,
    Invitation,
    Job,
    Media,
    Membership,
    Post,
    RefreshToken,
    Review,
    Submission,
    User,
    Workspace,
)
from fanal.adapters.publishers.simulator import SimulatorPublisher
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.api.auth.google_redirects import DELETION_COOKIE_NAME
from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.tokens import hash_token
from fanal.application.jobs.dispatch import DispatchReport
from fanal.application.media.files import DELETE_MEDIA_FILES_JOB, LATE_UPLOADS_DELAY
from fanal.domain.posts import PostStatus, ReviewDecision
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.adapters.security.scheduler_keys import INTERNAL_SECRET
from tests.api.posts.test_database import (
    PLANNED,
    Member,
    RefusingPublisher,
    SignallingPublisher,
    dispatch_at_each_try,
    dispatch_once,
    join_with_review,
    publish_now,
    schedule_on,
    sign_up,
)
from tests.api.posts.utils import utc_text
from tests.api.team.test_database import sent_token
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, START, FixedClock
from tests.application.jobs.fakes import RecordingMediaFiles

pytestmark = pytest.mark.database

TABLES = "users, workspaces, auth_attempts, jobs"
"""Tables that the tests empty, the others with them (`CASCADE`)."""

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, the admin of Maison Lumen."""

HUGO_EMAIL = "hugo@maisonlumen.fr"
"""Address of Hugo Martin, an editor of Maison Lumen."""

NINA_EMAIL = "nina@atelier-nord.fr"
"""Address of Nina Costa, in another workspace."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (proof of the tests)
"""Token of the proof from Google of the tests."""

BLOCKED_PROCESSES = """
    SELECT count(*) FROM pg_stat_activity
    WHERE datname = current_database() AND cardinality(pg_blocking_pids(pid)) > 0
"""
"""Query that counts the processes of the database that wait for a lock."""

NEW_YORK = "America/New_York"

MARCH_13_2027 = datetime(2027, 3, 13, 15, 0, tzinfo=UTC)
"""10 a.m. in New York, the day before it goes to summer time."""

NEW_YORK_MARCH_14, NEW_YORK_MARCH_15 = (
    datetime(2027, 3, day, 14, 0, tzinfo=UTC) for day in (14, 15)
)
"""10 a.m. in New York on the next two days, one hour earlier in UTC. Paris is still in winter."""


@pytest.fixture(scope="module")
def deletion_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("deletion")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, deletion_engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = deletion_engine.url.render_as_string(hide_password=False)
    settings.internal_secret = SecretStr(INTERNAL_SECRET)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL) as test_client:
            yield test_client
    finally:
        with deletion_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


@pytest.fixture
def db(deletion_engine: Engine) -> Iterator[Session]:
    """Session that reads and prepares the rows of the application."""
    with Session(deletion_engine) as session:
        yield session


@pytest.fixture
def camille(client: TestClient, db: Session) -> Member:
    """Camille Roux, alone in Maison Lumen."""
    return sign_up(client, db, email=CAMILLE_EMAIL, workspace="Maison Lumen")


def delete_me(client: TestClient, member: Member, *, password: str | None = PASSWORD) -> Response:
    """Delete the account of a member, with their password by default."""
    return client.post("/me/deletion", headers=member.headers, json={"password": password})


def id_of(db: Session, email: str) -> uuid.UUID:
    """Return the id of the account of an address."""
    return db.scalars(select(User.id).where(User.email == email)).one()


def make_admin(db: Session, email: str) -> None:
    """Give the admin role to the account of an address, in its workspace."""
    db.execute(
        update(Membership)
        .where(Membership.user_id == id_of(db, email))
        .values(role=Role.ADMIN, requires_review=False)
    )
    db.commit()


def join_as_admin(client: TestClient, db: Session, *, admin: Member) -> Member:
    """Sign up Hugo Martin, then make him the second admin of a workspace."""
    hugo = join_with_review(client, db, admin=admin)
    make_admin(db, HUGO_EMAIL)
    return hugo


def tables_naming(db: Session, needle: str) -> set[str]:
    """Return the tables that hold a text in any of their columns, JSON ones included."""
    db.rollback()
    return {
        name
        for name in Base.metadata.tables
        if db.scalar(
            text(f"SELECT count(*) FROM {name} AS line WHERE line::text ILIKE :pattern"),  # noqa: S608 (names of the models)
            {"pattern": f"%{needle}%"},
        )
    }


def submit_post(client: TestClient, member: Member, account_id: uuid.UUID) -> str:
    """Submit a new post of a member for review, and return its id."""
    created = client.post(
        "/posts",
        json={
            "title": "Nouvelles suspensions",
            "body": "Nos suspensions arrivent jeudi.",
            "scheduled_at": utc_text(PLANNED),
            "account_ids": [str(account_id)],
        },
        headers=member.headers,
    )
    post_id: str = created.json()["id"]
    submitted = client.post(f"/posts/{post_id}/submit", headers=member.headers)
    assert submitted.status_code == HTTPStatus.OK, submitted.json()
    return post_id


def deletion_jobs(db: Session) -> list[Job]:
    """Return the jobs that delete files, as they are now."""
    db.expire_all()
    return list(db.scalars(select(Job).where(Job.kind == DELETE_MEDIA_FILES_JOB)))


def add_media(db: Session, member: Member, *, name: str) -> Media:
    """Add an image to the library of a workspace."""
    media = Media(
        workspace_id=member.workspace_id,
        name=name,
        r2_key=f"{member.workspace_id}/{uuid.uuid4()}.jpg",
        mime_type="image/jpeg",
        size=2_457_600,
        alt_text="Suspension ambrée",
        created_at=START,
    )
    db.add(media)
    db.commit()
    return media


@dataclass
class HeldRequests:
    """Requests sent from other threads, each held back by a lock of Postgres."""

    engine: Engine
    responses: list[Response] = field(default_factory=list)
    threads: list[threading.Thread] = field(default_factory=list)

    def send(self, request: Callable[[], Response]) -> None:
        """Send a request, and wait until Postgres holds it back; fail after ten seconds."""
        thread = threading.Thread(target=lambda: self.responses.append(request()), daemon=True)
        self.threads.append(thread)
        thread.start()
        deadline = time.monotonic() + 10
        # Inside one transaction, Postgres would keep giving its first list of the processes.
        watcher = self.engine.execution_options(isolation_level="AUTOCOMMIT")
        with watcher.connect() as connection:
            while connection.scalars(text(BLOCKED_PROCESSES)).one() < len(self.threads):
                assert time.monotonic() < deadline, "The request waits for no lock."
                connection.execute(text("SELECT pg_sleep(0.02)"))

    def join(self) -> list[Response]:
        """Wait for the answers, and return them by status."""
        for thread in self.threads:
            thread.join(timeout=10)
        return sorted(self.responses, key=lambda response: response.status_code)


def test_leaves_no_trace_of_a_member_in_the_whole_database(
    client: TestClient, db: Session, deletion_engine: Engine, camille: Member
) -> None:
    # Nina invites the address before it has an account, the only time a workspace may.
    nina = sign_up(client, db, email=NINA_EMAIL, workspace="Atelier Nord", name="Nina Costa")
    invited = client.post(
        "/invitations", json={"email": HUGO_EMAIL, "role": "editor"}, headers=nina.headers
    )
    assert invited.status_code == HTTPStatus.CREATED
    hugo = join_with_review(client, db, admin=camille)
    post_id = submit_post(client, hugo, camille.account_id)
    sent_back = client.post(
        f"/posts/{post_id}/request-changes",
        json={"comment": "Ajoutez le prix."},
        headers=camille.headers,
    )
    assert sent_back.status_code == HTTPStatus.OK
    # The e-mails so far are sent, then another one waits.
    anyio.run(partial(dispatch_once, engine=deletion_engine, publisher=SimulatorPublisher()))
    client.post("/auth/password-reset", json={"email": HUGO_EMAIL})
    client.post("/auth/login", json={"email": HUGO_EMAIL, "password": "Wrong2026"})
    assert tables_naming(db, HUGO_EMAIL) == {"users", "invitations", "jobs"}
    assert tables_naming(db, "Hugo Martin") == {"users", "jobs"}
    hugo_id = id_of(db, HUGO_EMAIL)

    response = delete_me(client, hugo)

    assert response.status_code == HTTPStatus.NO_CONTENT
    for trace in (HUGO_EMAIL, "Hugo Martin", str(hugo_id), hash_attempt_key(HUGO_EMAIL)):
        assert tables_naming(db, trace) == set(), trace
    post = db.scalars(select(Post)).one()
    assert (str(post.id), post.author_id, post.workspace_id) == (
        post_id,
        None,
        camille.workspace_id,
    )
    assert db.scalars(select(Submission.submitter_id)).all() == [None]
    assert db.scalars(select(Review.comment)).all() == ["Ajoutez le prix."]


def test_leaves_no_trace_of_an_admin_who_reviewed_and_invited(
    client: TestClient, db: Session, camille: Member
) -> None:
    hugo = join_with_review(client, db, admin=camille)
    post_id = submit_post(client, hugo, camille.account_id)
    make_admin(db, HUGO_EMAIL)
    client.post(
        "/invitations",
        json={"email": "lea@maisonlumen.fr", "role": "editor"},
        headers=camille.headers,
    )
    db.add(
        Review(
            workspace_id=camille.workspace_id,
            post_id=uuid.UUID(post_id),
            reviewer_id=id_of(db, CAMILLE_EMAIL),
            decision=ReviewDecision.APPROVED,
        )
    )
    db.commit()
    assert "jobs" in tables_naming(db, "Camille Roux")
    camille_id = id_of(db, CAMILLE_EMAIL)

    response = delete_me(client, camille)

    assert response.status_code == HTTPStatus.NO_CONTENT
    for trace in (CAMILLE_EMAIL, "Camille Roux", str(camille_id)):
        assert tables_naming(db, trace) == set(), trace
    assert db.scalars(select(Review.reviewer_id)).all() == [None]
    invitation = db.scalars(select(Invitation)).one()
    assert (invitation.email, invitation.invited_by_id) == ("lea@maisonlumen.fr", None)
    [email] = db.scalars(select(Job.payload).where(Job.payload["to"].astext == invitation.email))
    assert email["template"] == "invitation", "the invitation still leaves"


def test_closes_every_session_of_the_account(client: TestClient, camille: Member) -> None:
    credentials = {"email": CAMILLE_EMAIL, "password": PASSWORD}
    phone = client.post("/auth/login", json=credentials)
    on_the_phone = {"Authorization": f"Bearer {phone.json()['access_token']}"}
    refresh_cookie = {"Cookie": f"{REFRESH_COOKIE_NAME}={phone.cookies[REFRESH_COOKIE_NAME]}"}

    assert delete_me(client, camille).status_code == HTTPStatus.NO_CONTENT

    client.cookies.clear()
    assert client.get("/me", headers=on_the_phone).status_code == HTTPStatus.UNAUTHORIZED
    assert client.get("/posts", headers=on_the_phone).status_code == HTTPStatus.UNAUTHORIZED
    assert client.post("/auth/refresh", headers=refresh_cookie).status_code == (
        HTTPStatus.UNAUTHORIZED
    )
    assert_problem(
        client.post("/auth/login", json=credentials),
        status=HTTPStatus.UNAUTHORIZED,
        code="invalid-credentials",
    )


def test_gives_the_address_a_new_account_without_the_former_one(
    client: TestClient, db: Session, camille: Member
) -> None:
    schedule_on(client, camille, camille.account_id)
    delete_me(client, camille)

    again = sign_up(client, db, email=CAMILLE_EMAIL, workspace="Maison Lumen")

    assert again.workspace_id != camille.workspace_id
    assert client.get("/posts", headers=again.headers).json() == {"items": []}


def test_deletes_an_empty_workspace_with_its_media(
    client: TestClient, db: Session, deletion_engine: Engine, camille: Member
) -> None:
    nina = sign_up(client, db, email=NINA_EMAIL, workspace="Atelier Nord", name="Nina Costa")
    lamp = add_media(db, camille, name="Suspension Opaline")
    keys = [lamp.r2_key, add_media(db, camille, name="Lampe Ambre").r2_key]
    add_media(db, nina, name="Vase")
    schedule_on(client, camille, camille.account_id, media_ids=[str(lamp.id)])
    schedule_on(client, nina, nina.account_id)
    client.post(
        "/invitations",
        json={"email": "lea@maisonlumen.fr", "role": "editor"},
        headers=camille.headers,
    )
    token = sent_token(deletion_engine, "lea@maisonlumen.fr")

    assert delete_me(client, camille).status_code == HTTPStatus.NO_CONTENT

    assert tables_naming(db, str(camille.workspace_id)) == {"jobs"}, "only the keys of its files"
    assert db.scalars(select(Workspace.name)).all() == ["Atelier Nord"]
    assert db.scalars(select(Media.name)).all() == ["Vase"]
    assert db.scalars(select(Post.workspace_id)).all() == [nina.workspace_id]
    assert_problem(
        client.get(f"/invitations/{token}"),
        status=HTTPStatus.NOT_FOUND,
        code="invitation-not-found",
    )
    assert [job.workspace_id for job in deletion_jobs(db)] == [None, None]

    # The storage fails for one file, then deletes both; a second pass catches a late upload.
    files = RecordingMediaFiles(failing={keys[1]})
    run = partial(dispatch_once, engine=deletion_engine, publisher=SimulatorPublisher())
    assert anyio.run(partial(run, media_files=files)) == DispatchReport(retried=1)
    files.failing.clear()
    anyio.run(partial(run, media_files=files, now=START + timedelta(minutes=1)))
    assert sorted(set(files.deleted)) == sorted(keys)
    files.deleted.clear()
    anyio.run(partial(run, media_files=files, now=START + LATE_UPLOADS_DELAY))
    assert sorted(files.deleted) == sorted(keys)
    assert [job.payload for job in deletion_jobs(db)] == [{}, {}]


def test_keeps_the_media_of_a_team(client: TestClient, db: Session, camille: Member) -> None:
    join_as_admin(client, db, admin=camille)
    add_media(db, camille, name="Suspension Opaline")

    assert delete_me(client, camille).status_code == HTTPStatus.NO_CONTENT

    assert db.scalars(select(Media.name)).all() == ["Suspension Opaline"]
    assert deletion_jobs(db) == []


def test_sends_a_scheduled_post_at_the_time_its_author_planned(
    client: TestClient, db: Session, deletion_engine: Engine, camille: Member
) -> None:
    hugo = join_as_admin(client, db, admin=camille)
    schedule_on(client, camille, camille.account_id)
    assert delete_me(client, camille).status_code == HTTPStatus.NO_CONTENT
    run = partial(dispatch_once, engine=deletion_engine, publisher=SimulatorPublisher())

    before = anyio.run(partial(run, now=PLANNED - timedelta(seconds=1)))
    on_time = anyio.run(partial(run, now=PLANNED))

    assert before.done == 0
    assert on_time.done == 1
    [post] = client.get("/posts", headers=hugo.headers).json()["items"]
    assert (post["status"], post["author"]) == ("published", None)


def test_repeats_a_daily_post_at_the_time_of_the_author_who_left(
    client: TestClient, db: Session, deletion_engine: Engine, camille: Member
) -> None:
    join_as_admin(client, db, admin=camille)
    post_id = schedule_on(client, camille, camille.account_id, repeat_rule="daily")
    db.execute(update(User).where(User.email == CAMILLE_EMAIL).values(timezone=NEW_YORK))
    db.execute(update(Post).values(scheduled_at=MARCH_13_2027))
    db.execute(update(Job).values(run_at=MARCH_13_2027))
    db.commit()

    assert delete_me(client, camille).status_code == HTTPStatus.NO_CONTENT

    db.expire_all()
    assert db.get_one(Post, uuid.UUID(post_id)).time_zone == NEW_YORK
    for now in (MARCH_13_2027, NEW_YORK_MARCH_14):
        anyio.run(
            partial(dispatch_once, engine=deletion_engine, publisher=SimulatorPublisher(), now=now)
        )
    db.expire_all()
    posts = db.scalars(select(Post).order_by(Post.scheduled_at)).all()
    assert [post.scheduled_at for post in posts] == [
        MARCH_13_2027,
        NEW_YORK_MARCH_14,
        NEW_YORK_MARCH_15,
    ]
    assert {post.author_id for post in posts} == {None}


@pytest.mark.parametrize("has_team", [True, False], ids=["in a team", "alone"])
def test_waits_for_the_daily_post_that_the_dispatcher_publishes(
    client: TestClient, db: Session, deletion_engine: Engine, camille: Member, has_team: bool
) -> None:
    if has_team:
        join_as_admin(client, db, admin=camille)
    schedule_on(client, camille, camille.account_id, repeat_rule="daily")
    db.execute(update(User).where(User.email == CAMILLE_EMAIL).values(timezone=NEW_YORK))
    db.commit()
    publisher = SignallingPublisher()
    dispatcher = threading.Thread(
        target=lambda: anyio.run(
            partial(dispatch_once, engine=deletion_engine, publisher=publisher, now=PLANNED)
        )
    )

    dispatcher.start()
    assert publisher.called.wait(timeout=10)
    response = delete_me(client, camille)
    dispatcher.join(timeout=10)

    assert response.status_code == HTTPStatus.NO_CONTENT
    posts = db.scalars(select(Post).order_by(Post.scheduled_at)).all()
    assert [(post.status, post.author_id, post.time_zone) for post in posts] == (
        [(PostStatus.PUBLISHED, None, NEW_YORK), (PostStatus.SCHEDULED, None, NEW_YORK)]
        if has_team
        else []
    )


def test_sends_no_e_mail_to_an_account_deleted_meanwhile(
    client: TestClient, db: Session, deletion_engine: Engine, camille: Member
) -> None:
    post_id = publish_now(client, camille, camille.account_id, title="Arrivage")
    join_as_admin(client, db, admin=camille)
    assert delete_me(client, camille).status_code == HTTPStatus.NO_CONTENT

    reports = dispatch_at_each_try(
        engine=deletion_engine, publisher=RefusingPublisher(refusing={Network.X})
    )

    assert reports[-1].failed == 1
    assert db.get_one(Post, uuid.UUID(post_id)).status is PostStatus.FAILED
    assert db.scalars(select(Job).where(Job.kind == "send_email")).all() == [], "nobody to tell"


@pytest.mark.parametrize(
    ("has_editor", "expected"),
    [
        (False, [HTTPStatus.NO_CONTENT, HTTPStatus.NO_CONTENT]),
        (True, [HTTPStatus.NO_CONTENT, HTTPStatus.CONFLICT]),
    ],
    ids=["alone together", "with an editor"],
)
def test_two_admins_who_leave_at_once_never_leave_a_team_without_admin(
    client: TestClient,
    db: Session,
    deletion_engine: Engine,
    camille: Member,
    has_editor: bool,
    expected: list[HTTPStatus],
) -> None:
    hugo = join_as_admin(client, db, admin=camille)
    if has_editor:
        lea = User(email="lea@maisonlumen.fr", name="Léa Moreau")
        db.add(lea)
        db.flush()
        db.add(Membership(workspace_id=camille.workspace_id, user_id=lea.id, role=Role.EDITOR))
        db.commit()
    db.scalars(select(Membership).with_for_update()).all()
    requests = HeldRequests(deletion_engine)

    requests.send(partial(delete_me, client, camille))
    requests.send(partial(delete_me, client, hugo))
    db.rollback()

    responses = requests.join()
    assert [response.status_code for response in responses] == expected
    roles = db.scalars(select(Membership.role).order_by(Membership.role)).all()
    if has_editor:
        assert_problem(responses[1], status=HTTPStatus.CONFLICT, code="last-admin")
        assert roles == [Role.ADMIN, Role.EDITOR]
    else:
        assert roles == []
        assert db.get(Workspace, camille.workspace_id) is None


def test_deletes_nothing_when_an_invitation_is_accepted_at_that_moment(
    client: TestClient, db: Session, deletion_engine: Engine, camille: Member
) -> None:
    client.post(
        "/invitations",
        json={"email": "lea@maisonlumen.fr", "role": "editor"},
        headers=camille.headers,
    )
    # What the acceptance of the invitation writes, before its commit.
    invitation = db.scalars(select(Invitation).with_for_update()).one()
    lea = User(email=invitation.email, name="Léa Moreau")
    db.add(lea)
    db.flush()
    db.add(Membership(workspace_id=camille.workspace_id, user_id=lea.id, role=Role.EDITOR))
    invitation.accepted_at = START
    db.flush()
    requests = HeldRequests(deletion_engine)

    requests.send(partial(delete_me, client, camille))
    db.commit()

    [response] = requests.join()
    assert_problem(response, status=HTTPStatus.CONFLICT, code="last-admin")
    assert db.scalars(select(func.count()).select_from(Membership)).one() == len(("camille", "léa"))
    assert client.get("/me", headers=camille.headers).status_code == HTTPStatus.OK


def test_uses_a_proof_from_google_once(client: TestClient, db: Session, camille: Member) -> None:
    hugo = join_with_review(client, db, admin=camille)
    db.add(
        AccountDeletionProof(
            user_id=id_of(db, CAMILLE_EMAIL),
            token_hash=hash_token(TOKEN),
            expires_at=START + timedelta(minutes=5),
        )
    )
    db.commit()
    headers = camille.headers | {"Cookie": f"{DELETION_COOKIE_NAME}={TOKEN}"}
    not_theirs = hugo.headers | {"Cookie": f"{DELETION_COOKIE_NAME}={TOKEN}"}

    of_another = client.post("/me/deletion", headers=not_theirs, json={"password": None})
    only_admin = client.post("/me/deletion", headers=headers, json={"password": None})
    again = client.post("/me/deletion", headers=headers, json={"password": None})

    assert_problem(of_another, status=HTTPStatus.CONFLICT, code="google-proof-missing")
    assert_problem(only_admin, status=HTTPStatus.CONFLICT, code="last-admin")
    assert_problem(again, status=HTTPStatus.CONFLICT, code="google-proof-missing")
    assert db.scalars(select(func.count()).select_from(User)).one() == len(("camille", "hugo"))


def test_deletes_an_account_without_a_password_on_its_proof_from_google(
    client: TestClient, db: Session, camille: Member
) -> None:
    user = db.scalars(select(User)).one()
    user.password_hash = None
    db.add(
        AccountDeletionProof(
            user_id=user.id,
            token_hash=hash_token(TOKEN),
            expires_at=START + timedelta(minutes=5),
        )
    )
    db.commit()

    response = client.post(
        "/me/deletion",
        headers=camille.headers | {"Cookie": f"{DELETION_COOKIE_NAME}={TOKEN}"},
        json={"password": None},
    )

    assert response.status_code == HTTPStatus.NO_CONTENT
    db.expire_all()
    for model in (User, Workspace, Membership, RefreshToken, AccountDeletionProof):
        assert db.scalars(select(func.count()).select_from(model)).one() == 0, model


def test_tells_the_place_of_the_caller_alone(
    client: TestClient, db: Session, camille: Member
) -> None:
    hugo = join_with_review(client, db, admin=camille)
    nina = sign_up(client, db, email=NINA_EMAIL, workspace="Atelier Nord", name="Nina Costa")

    answers = [
        client.get("/me/deletion", headers=member.headers).json()
        for member in (camille, hugo, nina)
    ]

    assert [
        (answer["workspace_name"], answer["other_members"], answer["is_only_admin"])
        for answer in answers
    ] == [("Maison Lumen", 1, True), ("Maison Lumen", 1, False), ("Atelier Nord", 0, False)]
