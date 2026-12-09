"""Tests of the whole cycle of a session on Postgres: sign-up, renewal, sign-in, with a password
or with Google, sign-out, the reset of a forgotten password, the profile, and what the database
keeps of them."""

import hashlib
from collections.abc import Iterator
from dataclasses import dataclass, field, replace
from datetime import timedelta
from http import HTTPStatus

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi import FastAPI
from fastapi.testclient import TestClient
from httpx2 import Response
from sqlalchemy import Engine, create_engine, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.demo.seed import seed_demo
from fanal.adapters.database.models import (
    AuthAttempt,
    Job,
    Membership,
    PasswordReset,
    RefreshToken,
    User,
    Workspace,
)
from fanal.adapters.security.access_tokens import JwtAccessTokens
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from fanal.application.emails.messages import EmailMessage
from fanal.cli import dispatch
from fanal.domain.attempts import LONGEST_WINDOW
from fanal.domain.demo import DEMO_VISITOR_EMAIL
from fanal.domain.jobs import JobStatus
from fanal.domain.workspaces import Role
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.application.auth.fakes import PASSWORD, START, FixedClock
from tests.application.auth.google_fakes import JADE, FakeGoogle, query_of
from tests.application.jobs.fakes import RecordingAlarm

pytestmark = pytest.mark.database

BASE_URL = "https://testserver"
"""Address of the API in the tests: HTTPS, or the client would not send the `Secure` cookie."""

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

SIGNUP = {
    "name": "Camille Roux",
    "email": "Camille@MaisonLumen.fr",
    "password": PASSWORD,
    "workspace_name": "Maison Lumen",
}
"""Body of the sign-up of the tests, with capitals in the address."""

TABLES = "users, workspaces, auth_attempts, jobs"
"""Tables that the tests empty, the others with them (`CASCADE`)."""


@pytest.fixture(scope="module")
def auth_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("auth")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def clock() -> FixedClock:
    """Clock of the application, which the tests move."""
    return FixedClock()


@pytest.fixture
def alarm() -> RecordingAlarm:
    """Alarm of the dispatcher of the application, which records its wake-ups."""
    return RecordingAlarm()


@pytest.fixture
def database_client(
    settings: Settings, auth_engine: Engine, clock: FixedClock, alarm: RecordingAlarm
) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = auth_engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources,
        passwords=Argon2PasswordHasher(CHEAPEST),
        clock=clock,
        dispatch_alarm=alarm,
    )
    try:
        with TestClient(app, base_url=BASE_URL) as client:
            yield client
    finally:
        with auth_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


@pytest.fixture
def db(auth_engine: Engine) -> Iterator[Session]:
    """Session that reads what the application saved."""
    with Session(auth_engine) as session:
        yield session


def cookie_of(response: Response) -> str:
    """Return the refresh token that a response puts in its cookie."""
    token = response.cookies.get(REFRESH_COOKIE_NAME)
    assert token
    return token


def sha256(value: str) -> str:
    """Return the SHA-256 of a value, in hexadecimal."""
    return hashlib.sha256(value.encode()).hexdigest()


def sessions(db: Session) -> list[RefreshToken]:
    """Return the refresh tokens, in the order of their expiry then of their id."""
    db.expire_all()
    return list(db.scalars(select(RefreshToken).order_by(RefreshToken.expires_at)))


def refresh_with(client: TestClient, token: str) -> Response:
    """Renew the session of a given refresh token, whatever the cookies of the client."""
    client.cookies.clear()
    return client.post("/auth/refresh", headers={"cookie": f"{REFRESH_COOKIE_NAME}={token}"})


def test_signs_up_the_admin_of_a_new_workspace(database_client: TestClient, db: Session) -> None:
    response = database_client.post("/auth/signup", json=SIGNUP)

    assert response.status_code == HTTPStatus.CREATED
    user = db.scalars(select(User)).one()
    workspace = db.scalars(select(Workspace)).one()
    membership = db.scalars(select(Membership)).one()
    assert (user.email, user.name) == (EMAIL, "Camille Roux")
    assert user.password_hash is not None
    assert user.password_hash.startswith("$argon2id$")
    assert PASSWORD not in user.password_hash
    assert workspace.name == "Maison Lumen"
    assert (membership.user_id, membership.workspace_id) == (user.id, workspace.id)
    assert membership.role is Role.ADMIN
    assert response.json()["user"]["id"] == str(user.id)
    assert response.json()["user"]["has_password"] is True
    assert response.json()["workspace"]["id"] == str(workspace.id)


def test_stores_the_refresh_token_hashed(database_client: TestClient, db: Session) -> None:
    token = cookie_of(database_client.post("/auth/signup", json=SIGNUP))

    [stored] = sessions(db)
    assert stored.token_hash == sha256(token)
    assert token not in stored.token_hash
    assert stored.expires_at == START + timedelta(hours=12)
    assert (stored.persistent, stored.revoked_at, stored.replaced_at) == (False, None, None)


def test_issues_an_access_token_that_the_api_reads(
    database_client: TestClient, db: Session
) -> None:
    body = database_client.post("/auth/signup", json=SIGNUP).json()

    app = database_client.app
    assert isinstance(app, FastAPI)
    tokens = app.state.resources.access_tokens
    assert isinstance(tokens, JwtAccessTokens)
    claims = tokens.read(body["access_token"], now=START)
    [stored] = sessions(db)
    assert str(claims.user_id) == body["user"]["id"]
    assert claims.session_id == stored.session_id
    assert stored.session_started_at == START


def test_runs_the_whole_cycle_of_a_session(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    signed_up = cookie_of(database_client.post("/auth/signup", json=SIGNUP))
    clock.advance(timedelta(minutes=20))

    renewal = database_client.post("/auth/refresh")
    assert renewal.status_code == HTTPStatus.OK
    renewed = cookie_of(renewal)
    replaced, current = sessions(db)
    assert replaced.token_hash == sha256(signed_up)
    assert replaced.revoked_at == replaced.replaced_at == START + timedelta(minutes=20)
    assert current.token_hash == sha256(renewed)
    assert current.expires_at == START + timedelta(minutes=20, hours=12)

    database_client.cookies.clear()
    login = database_client.post(
        "/auth/login", json={"email": EMAIL, "password": PASSWORD, "remember": True}
    )
    assert login.status_code == HTTPStatus.OK
    persistent = sessions(db)[-1]
    assert persistent.persistent is True
    assert persistent.expires_at == START + timedelta(minutes=20, days=30)

    assert database_client.post("/auth/logout").status_code == HTTPStatus.NO_CONTENT
    assert sessions(db)[-1].revoked_at == START + timedelta(minutes=20)
    assert sessions(db)[-1].replaced_at is None

    assert refresh_with(database_client, cookie_of(login)).status_code == HTTPStatus.UNAUTHORIZED
    assert refresh_with(database_client, renewed).status_code == HTTPStatus.OK


def test_closes_every_session_when_a_replaced_token_comes_back(
    database_client: TestClient, db: Session
) -> None:
    stolen = cookie_of(database_client.post("/auth/signup", json=SIGNUP))
    renewed = cookie_of(database_client.post("/auth/refresh"))
    database_client.cookies.clear()
    other_device = cookie_of(
        database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    )

    response = refresh_with(database_client, stolen)

    assert response.status_code == HTTPStatus.UNAUTHORIZED
    assert all(session.revoked_at is not None for session in sessions(db))
    for token in (renewed, other_device):
        assert refresh_with(database_client, token).status_code == HTTPStatus.UNAUTHORIZED


def seed_the_demo(db: Session) -> None:
    """Fill the Maison Lumen workspace, with its shared demo account, as the reset of a night."""
    seed_demo(db, now=START)
    db.commit()


def test_opens_the_demo_on_the_seeded_workspace(database_client: TestClient, db: Session) -> None:
    seed_the_demo(db)

    response = database_client.post("/auth/demo")

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert (body["user"]["email"], body["user"]["name"]) == (DEMO_VISITOR_EMAIL, "Visiteur Démo")
    assert (body["workspace"]["name"], body["workspace"]["role"]) == ("Maison Lumen", "editor")
    assert body["workspace"]["requires_review"] is False
    [stored] = sessions(db)
    assert stored.token_hash == sha256(cookie_of(response))
    assert stored.persistent is False


def test_closes_only_the_demo_session_of_a_replaced_token(
    database_client: TestClient, db: Session
) -> None:
    seed_the_demo(db)
    reused = cookie_of(database_client.post("/auth/demo"))
    renewed = cookie_of(database_client.post("/auth/refresh"))
    database_client.cookies.clear()
    other_visitor = cookie_of(database_client.post("/auth/demo"))

    response = refresh_with(database_client, reused)

    assert response.status_code == HTTPStatus.UNAUTHORIZED
    assert refresh_with(database_client, renewed).status_code == HTTPStatus.UNAUTHORIZED
    assert refresh_with(database_client, other_visitor).status_code == HTTPStatus.OK


def test_answers_503_without_the_demo(database_client: TestClient) -> None:
    response = database_client.post("/auth/demo")

    assert response.status_code == HTTPStatus.SERVICE_UNAVAILABLE
    assert response.json()["type"].endswith("demo-unavailable")


def test_refuses_an_expired_session(database_client: TestClient, clock: FixedClock) -> None:
    database_client.post("/auth/signup", json=SIGNUP)
    clock.advance(timedelta(hours=12))

    response = database_client.post("/auth/refresh")

    assert response.status_code == HTTPStatus.UNAUTHORIZED
    assert response.json()["type"].endswith("/invalid-session")


def test_refuses_a_second_account_for_an_address_in_any_case(
    database_client: TestClient, db: Session
) -> None:
    database_client.post("/auth/signup", json=SIGNUP)

    response = database_client.post("/auth/signup", json={**SIGNUP, "email": EMAIL.upper()})

    assert response.status_code == HTTPStatus.CONFLICT
    assert db.scalar(select(User).where(User.email == EMAIL)) is not None
    assert len(db.scalars(select(Workspace)).all()) == 1


def test_signs_in_with_the_address_in_any_case(database_client: TestClient) -> None:
    database_client.post("/auth/signup", json=SIGNUP)

    response = database_client.post(
        "/auth/login", json={"email": " CAMILLE@maisonlumen.fr ", "password": PASSWORD}
    )

    assert response.status_code == HTTPStatus.OK
    assert response.json()["workspace"]["role"] == "admin"


def test_waits_after_five_failures_then_lets_the_address_in(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    database_client.post("/auth/signup", json=SIGNUP)
    wrong = {"email": EMAIL, "password": PASSWORD.lower()}
    for _ in range(5):
        response = database_client.post("/auth/login", json=wrong)
        assert response.status_code == HTTPStatus.UNAUTHORIZED

    refused = database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert refused.status_code == HTTPStatus.TOO_MANY_REQUESTS
    assert refused.headers["retry-after"] == "900"
    key_hashes = set(db.scalars(select(AuthAttempt.key_hash)))
    assert sha256(EMAIL) in key_hashes
    assert all(EMAIL not in key_hash for key_hash in key_hashes)

    clock.advance(timedelta(minutes=15))
    accepted = database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    assert accepted.status_code == HTTPStatus.OK
    db.expire_all()
    assert sha256(EMAIL) not in set(db.scalars(select(AuthAttempt.key_hash)))


def test_forgets_the_attempts_older_than_every_window(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    clock.advance(LONGEST_WINDOW + timedelta(seconds=1))

    database_client.post("/auth/login", json={"email": "hugo@maisonlumen.fr", "password": "x"})

    times = set(db.scalars(select(AuthAttempt.attempted_at)))
    assert times == {START + LONGEST_WINDOW + timedelta(seconds=1)}


NEW_PASSWORD = "Phare2027"  # noqa: S105 (password of the tests)
"""Password that replaces the first one."""


@dataclass
class RecordingSender:
    """Sender that keeps the e-mails instead of delivering them."""

    sent: list[EmailMessage] = field(default_factory=list)

    async def send(self, message: EmailMessage) -> None:
        self.sent.append(message)


def bearer(response: Response) -> dict[str, str]:
    """Return the header of the access token of a session that a response opened."""
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_wakes_the_dispatcher_once_the_e_mail_of_a_request_is_saved(
    database_client: TestClient, alarm: RecordingAlarm
) -> None:
    database_client.post("/auth/signup", json=SIGNUP)
    database_client.cookies.clear()
    assert alarm.due_times == []

    requested = database_client.post("/auth/password-reset", json={"email": EMAIL})

    assert requested.status_code == HTTPStatus.ACCEPTED
    assert alarm.calls[-1] == [START]


def test_wakes_the_dispatcher_for_no_e_mail_to_an_unknown_address(
    database_client: TestClient, alarm: RecordingAlarm
) -> None:
    requested = database_client.post("/auth/password-reset", json={"email": "nobody@example.com"})

    assert requested.status_code == HTTPStatus.ACCEPTED
    assert alarm.due_times == []


def test_resets_a_forgotten_password_by_e_mail(
    database_client: TestClient, db: Session, settings: Settings
) -> None:
    signed_up = cookie_of(database_client.post("/auth/signup", json=SIGNUP))
    database_client.cookies.clear()

    requested = database_client.post("/auth/password-reset", json={"email": EMAIL})

    assert requested.status_code == HTTPStatus.ACCEPTED
    [job] = db.scalars(select(Job)).all()
    [link] = db.scalars(select(PasswordReset)).all()
    token = job.payload["token"]
    assert (job.kind, job.status, job.workspace_id) == ("send_email", JobStatus.QUEUED, None)
    assert link.token_hash == sha256(token)
    assert link.expires_at == START + timedelta(hours=1)

    sender = RecordingSender()
    assert dispatch(settings=settings, sender=sender) == 0
    [message] = sender.sent
    assert message.to == EMAIL
    assert f"http://localhost:5173/mot-de-passe-oublie?jeton={token}" in message.text
    db.expire_all()
    assert db.scalars(select(Job)).one().payload == {"template": "password_reset"}

    checked = database_client.post("/auth/password-reset/check", json={"token": token})
    assert checked.json() == {"email": EMAIL}
    confirmed = database_client.post(
        "/auth/password-reset/confirm", json={"token": token, "password": NEW_PASSWORD}
    )
    assert confirmed.status_code == HTTPStatus.NO_CONTENT

    assert db.scalars(select(PasswordReset)).all() == []
    assert db.scalars(select(User)).one().password_changed_at == START
    assert refresh_with(database_client, signed_up).status_code == HTTPStatus.UNAUTHORIZED
    database_client.cookies.clear()
    old = database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    new = database_client.post("/auth/login", json={"email": EMAIL, "password": NEW_PASSWORD})
    assert (old.status_code, new.status_code) == (HTTPStatus.UNAUTHORIZED, HTTPStatus.OK)


def test_sends_nothing_for_an_unknown_address(
    database_client: TestClient, db: Session, settings: Settings
) -> None:
    response = database_client.post("/auth/password-reset", json={"email": EMAIL})

    assert response.status_code == HTTPStatus.ACCEPTED
    assert db.scalars(select(Job)).all() == []
    sender = RecordingSender()
    assert dispatch(settings=settings, sender=sender) == 0
    assert sender.sent == []


def test_reads_and_changes_the_profile(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    headers = bearer(database_client.post("/auth/signup", json=SIGNUP))
    clock.advance(timedelta(minutes=5))

    profile = database_client.get("/me", headers=headers)
    changed = database_client.patch(
        "/me",
        headers=headers,
        json={"name": "Camille Roux-Martin", "email": "camille@lumen.fr", "time_zone": "UTC"},
    )

    assert profile.status_code == HTTPStatus.OK
    assert profile.json()["session_started_at"] == "2026-12-03T09:00:00Z"
    assert changed.status_code == HTTPStatus.OK
    user = db.scalars(select(User)).one()
    assert (user.name, user.email, user.timezone) == (
        "Camille Roux-Martin",
        "camille@lumen.fr",
        "UTC",
    )
    assert changed.json()["password_changed_at"] == profile.json()["password_changed_at"]


def test_refuses_the_address_of_another_profile(database_client: TestClient) -> None:
    database_client.post("/auth/signup", json={**SIGNUP, "email": "hugo@maisonlumen.fr"})
    headers = bearer(database_client.post("/auth/signup", json=SIGNUP))

    response = database_client.patch("/me", headers=headers, json={"email": "Hugo@MaisonLumen.fr"})

    assert response.status_code == HTTPStatus.CONFLICT


def test_changes_the_password_and_closes_the_other_sessions(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    signup = database_client.post("/auth/signup", json=SIGNUP)
    this_device = cookie_of(signup)
    database_client.cookies.clear()
    clock.advance(timedelta(minutes=1))
    other_device = cookie_of(
        database_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})
    )
    database_client.cookies.clear()

    response = database_client.post(
        "/me/password",
        headers=bearer(signup),
        json={"current_password": PASSWORD, "new_password": NEW_PASSWORD},
    )

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert refresh_with(database_client, other_device).status_code == HTTPStatus.UNAUTHORIZED
    renewal = refresh_with(database_client, this_device)
    assert renewal.status_code == HTTPStatus.OK
    profile = database_client.get("/me", headers=bearer(renewal)).json()
    started_at, changed_at = profile["session_started_at"], profile["password_changed_at"]
    assert (started_at, changed_at) == ("2026-12-03T09:00:00Z", "2026-12-03T09:01:00Z")


def test_signs_in_with_google_on_the_account_of_the_address(
    database_client: TestClient, db: Session
) -> None:
    database_client.post("/auth/signup", json=SIGNUP)
    database_client.cookies.clear()
    app = database_client.app
    assert isinstance(app, FastAPI)
    app.state.resources = replace(app.state.resources, google_accounts=FakeGoogle())
    start = database_client.post("/auth/google", json={"remember": True})
    state = query_of(start.json()["authorize_url"])["state"]

    response = database_client.get(
        "/auth/google/callback",
        params={"state": state, "code": "4/0A-code"},
        follow_redirects=False,
    )

    assert response.status_code == HTTPStatus.SEE_OTHER
    token = cookie_of(response)
    persistent = [session for session in sessions(db) if session.token_hash == sha256(token)]
    assert [session.persistent for session in persistent] == [True]
    renewal = refresh_with(database_client, token)
    assert renewal.status_code == HTTPStatus.OK
    assert renewal.json()["user"]["email"] == EMAIL
    assert renewal.json()["user"]["has_password"] is True


def sign_up_with_google(database_client: TestClient) -> Response:
    """Sign Jade Morel up with Google, through the pages of Google and the sign-up step, and
    return the answer of the sign-up."""
    app = database_client.app
    assert isinstance(app, FastAPI)
    google = FakeGoogle(identity=JADE)
    app.state.resources = replace(app.state.resources, google_accounts=google)
    start = database_client.post("/auth/google", json={"remember": True})
    state = query_of(start.json()["authorize_url"])["state"]
    callback = database_client.get(
        "/auth/google/callback",
        params={"state": state, "code": "4/0A-code"},
        follow_redirects=False,
    )
    assert callback.headers["location"].endswith("/inscription/google")
    assert database_client.get("/auth/google/signup").json() == {
        "email": JADE.email,
        "name": "Jade Morel",
    }
    return database_client.post(
        "/auth/google/signup", json={"workspace_name": "Atelier Morel", "accept_terms": True}
    )


def test_signs_up_with_google_an_address_without_an_account(
    database_client: TestClient, db: Session
) -> None:
    response = sign_up_with_google(database_client)

    assert response.status_code == HTTPStatus.CREATED
    user = db.scalars(select(User).where(User.email == JADE.email)).one()
    assert user.password_hash is None
    assert user.name == "Jade Morel"
    membership = db.scalars(select(Membership).where(Membership.user_id == user.id)).one()
    assert membership.role is Role.ADMIN
    workspace = db.get(Workspace, membership.workspace_id)
    assert workspace is not None
    assert workspace.name == "Atelier Morel"
    token = cookie_of(response)
    [session] = [session for session in sessions(db) if session.token_hash == sha256(token)]
    assert session.persistent
    assert response.json()["user"]["has_password"] is False
    renewed_user = refresh_with(database_client, token).json()["user"]
    assert (renewed_user["email"], renewed_user["has_password"]) == (JADE.email, False)
    database_client.cookies.clear()
    login = database_client.post("/auth/login", json={"email": JADE.email, "password": PASSWORD})
    assert login.status_code == HTTPStatus.UNAUTHORIZED


def test_lets_an_account_created_with_google_choose_a_password(
    database_client: TestClient, db: Session, clock: FixedClock
) -> None:
    headers = bearer(sign_up_with_google(database_client))
    assert database_client.get("/me", headers=headers).json()["has_password"] is False
    clock.advance(timedelta(minutes=1))

    response = database_client.post(
        "/me/password", headers=headers, json={"new_password": NEW_PASSWORD}
    )

    assert response.status_code == HTTPStatus.NO_CONTENT
    profile = database_client.get("/me", headers=headers).json()
    assert (profile["has_password"], profile["password_changed_at"]) == (
        True,
        "2026-12-03T09:01:00Z",
    )
    database_client.cookies.clear()
    login = database_client.post(
        "/auth/login", json={"email": JADE.email, "password": NEW_PASSWORD}
    )
    assert login.status_code == HTTPStatus.OK
    assert login.json()["user"]["has_password"] is True
    missing = database_client.post(
        "/me/password", headers=headers, json={"new_password": "Lanterne2027"}
    )
    assert missing.status_code == HTTPStatus.UNPROCESSABLE_CONTENT
