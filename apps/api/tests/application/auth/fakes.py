"""In-memory doubles of the interfaces of the authentication, to test the use cases alone."""

import uuid
from collections.abc import Collection, Mapping
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

from fanal.application.auth.errors import EmailTakenError, InvalidAccessTokenError
from fanal.application.auth.ports import (
    AccessClaims,
    AttemptSummary,
    AuthServices,
    ProfileChanges,
    SessionIdentity,
    StoredPasswordReset,
    StoredProfile,
    StoredSession,
    StoredUser,
)
from fanal.application.auth.tokens import hash_token
from fanal.application.jobs.ports import JobPayload, StoredJob
from fanal.domain.attempts import ATTEMPT_LIMITS, AttemptKind, AttemptLimit
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DEMO_VISITOR_NAME
from fanal.domain.jobs import JobStatus
from fanal.domain.sessions import ACCESS_TOKEN_LIFETIME
from fanal.domain.workspaces import Role, review_required

START = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the clock at the start of each test: Thursday 3 December 2026, 10 a.m. in Paris."""

PASSWORD = "Lanterne2026"  # noqa: S105 (password of the accounts of the tests)
"""Password of the accounts that the doubles hold."""

HASH_PREFIX = "hashed:"
"""Start of the hashes of `PlainPasswordHasher`, which keep the password readable."""

OLD_HASH_PREFIX = "old:"
"""Start of a hash made with older settings, which `needs_rehash` reports."""

SIGNED_UP_AT = START - timedelta(days=90)
"""Time the accounts of the doubles chose their password: three months before the tests."""


@dataclass
class FixedClock:
    """Clock that moves only when a test says so."""

    current: datetime = START

    def now(self) -> datetime:
        return self.current

    def advance(self, delta: timedelta) -> None:
        """Move the clock forward."""
        self.current += delta


@dataclass
class PlainPasswordHasher:
    """Hasher whose hashes show the password, recording each check."""

    checked: list[str | None] = field(default_factory=list)
    """Hash of each check, none for a check without hash."""

    async def hash(self, password: str) -> str:
        return HASH_PREFIX + password

    async def verify(self, *, password_hash: str | None, password: str) -> bool:
        self.checked.append(password_hash)
        if password_hash is None:
            return False
        return password_hash.split(":", 1)[-1] == password

    def needs_rehash(self, password_hash: str) -> bool:
        return password_hash.startswith(OLD_HASH_PREFIX)


class FakeAccessTokens:
    """Issuer of readable access tokens: the user, the session and the time of issue."""

    def issue(self, *, user_id: uuid.UUID, session_id: uuid.UUID, now: datetime) -> str:
        return f"access:{user_id}:{session_id}:{int(now.timestamp())}"

    def read(self, token: str, *, now: datetime) -> AccessClaims:
        try:
            prefix, user_id, session_id, issued_at = token.split(":")
            claims = AccessClaims(user_id=uuid.UUID(user_id), session_id=uuid.UUID(session_id))
            expires_at = datetime.fromtimestamp(int(issued_at), UTC) + ACCESS_TOKEN_LIFETIME
        except ValueError as error:
            raise InvalidAccessTokenError(str(error)) from error
        if prefix != "access" or expires_at <= now:
            raise InvalidAccessTokenError("The access token has expired.")
        return claims


@dataclass
class FakeUser:
    """User of `InMemoryAccounts`."""

    id: uuid.UUID
    email: str
    name: str
    password_hash: str | None
    workspaces: list[tuple[uuid.UUID, str, Role]] = field(default_factory=list)
    """Workspaces of the user, in the order they joined them: id, name and role."""
    requires_review: bool = False
    """Whether an admin asked for a review of the posts of the user, in their first workspace."""
    time_zone: str = "Europe/Paris"
    password_changed_at: datetime = SIGNED_UP_AT

    def stored(self) -> StoredUser:
        """Return the user as the repository finds them."""
        return StoredUser(
            id=self.id, email=self.email, name=self.name, password_hash=self.password_hash
        )


@dataclass
class InMemoryAccounts:
    """Users and workspaces in a dictionary, by address."""

    users: dict[str, FakeUser] = field(default_factory=dict)

    def add_user(
        self,
        *,
        email: str = "camille@maisonlumen.fr",
        password_hash: str | None = HASH_PREFIX + PASSWORD,
        workspace: str | None = "Maison Lumen",
    ) -> FakeUser:
        """Add a user, admin of a workspace unless `workspace` is none."""
        user = FakeUser(
            id=uuid.uuid4(), email=email, name="Camille Roux", password_hash=password_hash
        )
        if workspace is not None:
            user.workspaces.append((uuid.uuid4(), workspace, Role.ADMIN))
        self.users[email] = user
        return user

    def add_demo_visitor(self) -> FakeUser:
        """Add the shared demo account: an editor of Maison Lumen without a password."""
        visitor = self.add_user(email=DEMO_VISITOR_EMAIL, password_hash=None, workspace=None)
        visitor.name = DEMO_VISITOR_NAME
        visitor.workspaces.append((uuid.uuid4(), "Maison Lumen", Role.EDITOR))
        return visitor

    def by_id(self, user_id: uuid.UUID) -> FakeUser | None:
        """Return the user of an id, or none."""
        return next((user for user in self.users.values() if user.id == user_id), None)

    async def find_user_by_email(self, email: str) -> StoredUser | None:
        user = self.users.get(email)
        return None if user is None else user.stored()

    async def find_user_by_id(self, user_id: uuid.UUID) -> StoredUser | None:
        user = self.by_id(user_id)
        return None if user is None else user.stored()

    async def create_owner(
        self, *, name: str, email: str, password_hash: str | None, workspace_name: str
    ) -> SessionIdentity:
        if email in self.users:
            raise EmailTakenError
        user = FakeUser(id=uuid.uuid4(), email=email, name=name, password_hash=password_hash)
        user.workspaces.append((uuid.uuid4(), workspace_name, Role.ADMIN))
        self.users[email] = user
        identity = await self.find_identity(user.id)
        assert identity is not None
        return identity

    async def create_user(self, *, name: str, email: str, password_hash: str) -> uuid.UUID:
        if email in self.users:
            raise EmailTakenError
        user = FakeUser(id=uuid.uuid4(), email=email, name=name, password_hash=password_hash)
        self.users[email] = user
        return user.id

    async def find_identity(self, user_id: uuid.UUID) -> SessionIdentity | None:
        user = self.by_id(user_id)
        if user is None or not user.workspaces:
            return None
        workspace_id, workspace_name, role = user.workspaces[0]
        return SessionIdentity(
            user_id=user.id,
            email=user.email,
            name=user.name,
            workspace_id=workspace_id,
            workspace_name=workspace_name,
            role=role,
            has_password=user.password_hash is not None,
            requires_review=review_required(role=role, requires_review=user.requires_review),
        )

    async def update_password_hash(self, *, user_id: uuid.UUID, password_hash: str) -> None:
        user = self.by_id(user_id)
        assert user is not None
        user.password_hash = password_hash

    async def change_password(
        self, *, user_id: uuid.UUID, password_hash: str, now: datetime
    ) -> None:
        user = self.by_id(user_id)
        assert user is not None
        user.password_hash = password_hash
        user.password_changed_at = now

    async def find_profile(self, user_id: uuid.UUID) -> StoredProfile | None:
        user = self.by_id(user_id)
        if user is None:
            return None
        return StoredProfile(
            user_id=user.id,
            email=user.email,
            name=user.name,
            time_zone=user.time_zone,
            password_changed_at=user.password_changed_at,
            has_password=user.password_hash is not None,
        )

    async def update_profile(self, *, user_id: uuid.UUID, changes: ProfileChanges) -> None:
        user = self.by_id(user_id)
        assert user is not None
        if changes.email is not None and changes.email != user.email:
            if changes.email in self.users:
                raise EmailTakenError
            del self.users[user.email]
            user.email = changes.email
            self.users[user.email] = user
        user.name = changes.name if changes.name is not None else user.name
        user.time_zone = changes.time_zone if changes.time_zone is not None else user.time_zone


@dataclass
class FakeSession:
    """Refresh token of `InMemorySessions`."""

    id: uuid.UUID
    user_id: uuid.UUID
    token_hash: str
    expires_at: datetime
    persistent: bool
    session_id: uuid.UUID
    session_started_at: datetime
    revoked_at: datetime | None = None
    replaced_at: datetime | None = None


@dataclass
class InMemorySessions:
    """Refresh tokens in a list, in the order they were stored."""

    sessions: list[FakeSession] = field(default_factory=list)

    def valid(self) -> list[FakeSession]:
        """Return the sessions that are not revoked."""
        return [session for session in self.sessions if session.revoked_at is None]

    async def add(
        self,
        *,
        user_id: uuid.UUID,
        token_hash: str,
        expires_at: datetime,
        persistent: bool,
        session_id: uuid.UUID,
        session_started_at: datetime,
    ) -> None:
        self.sessions.append(
            FakeSession(
                id=uuid.uuid4(),
                user_id=user_id,
                token_hash=token_hash,
                expires_at=expires_at,
                persistent=persistent,
                session_id=session_id,
                session_started_at=session_started_at,
            )
        )

    async def find_for_update(self, token_hash: str) -> StoredSession | None:
        session = next((s for s in self.sessions if s.token_hash == token_hash), None)
        if session is None:
            return None
        return StoredSession(
            id=session.id,
            user_id=session.user_id,
            expires_at=session.expires_at,
            revoked_at=session.revoked_at,
            replaced_at=session.replaced_at,
            persistent=session.persistent,
            session_id=session.session_id,
            session_started_at=session.session_started_at,
        )

    async def revoke(self, *, session_id: uuid.UUID, now: datetime) -> None:
        for session in self.sessions:
            if session.id == session_id and session.revoked_at is None:
                session.revoked_at = now

    async def replace(self, *, session_id: uuid.UUID, now: datetime) -> None:
        for session in self.sessions:
            if session.id == session_id and session.revoked_at is None:
                session.revoked_at = session.replaced_at = now

    async def revoke_all(
        self, *, user_id: uuid.UUID, now: datetime, except_session_id: uuid.UUID | None = None
    ) -> None:
        for session in self.sessions:
            is_kept = session.session_id == except_session_id
            if session.user_id == user_id and session.revoked_at is None and not is_kept:
                session.revoked_at = now

    async def revoke_session(self, *, session_id: uuid.UUID, now: datetime) -> None:
        for session in self.sessions:
            if session.session_id == session_id and session.revoked_at is None:
                session.revoked_at = now

    async def find_started_at(self, session_id: uuid.UUID) -> datetime | None:
        starts = [s.session_started_at for s in self.sessions if s.session_id == session_id]
        return min(starts, default=None)


@dataclass
class FakePasswordReset:
    """Link of `InMemoryPasswordResets`."""

    user_id: uuid.UUID
    token_hash: str
    expires_at: datetime


@dataclass
class InMemoryPasswordResets:
    """Password reset links in a list, with the accounts that their users have."""

    accounts: "InMemoryAccounts"
    links: list[FakePasswordReset] = field(default_factory=list)
    locked: list[str] = field(default_factory=list)
    """Hash of each link read to be used."""

    def add_link(self, *, user_id: uuid.UUID, token: str, expires_at: datetime) -> None:
        """Store a link of a user, as a request would."""
        self.links.append(FakePasswordReset(user_id, hash_token(token), expires_at))

    async def replace(self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime) -> None:
        await self.delete_for_user(user_id)
        self.links.append(FakePasswordReset(user_id, token_hash, expires_at))

    async def find(self, token_hash: str) -> StoredPasswordReset | None:
        link = next((link for link in self.links if link.token_hash == token_hash), None)
        user = None if link is None else self.accounts.by_id(link.user_id)
        if link is None or user is None:
            return None
        return StoredPasswordReset(user_id=user.id, email=user.email, expires_at=link.expires_at)

    async def find_for_update(self, token_hash: str) -> StoredPasswordReset | None:
        self.locked.append(token_hash)
        return await self.find(token_hash)

    async def delete_for_user(self, user_id: uuid.UUID) -> None:
        self.links = [link for link in self.links if link.user_id != user_id]


@dataclass
class InMemoryDeletionProofs:
    """Proofs of the users who are about to delete their account, by the hash of their token."""

    proofs: dict[str, tuple[uuid.UUID, datetime]] = field(default_factory=dict)

    def add_proof(self, *, user_id: uuid.UUID, token: str, expires_at: datetime) -> None:
        """Store a proof of a user, as the end of the way to Google would."""
        self.proofs[hash_token(token)] = (user_id, expires_at)

    async def replace(self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime) -> None:
        self.proofs = {key: proof for key, proof in self.proofs.items() if proof[0] != user_id}
        self.proofs[token_hash] = (user_id, expires_at)

    async def take(self, *, user_id: uuid.UUID, token_hash: str) -> datetime | None:
        owner, expires_at = self.proofs.get(token_hash, (None, None))
        if owner != user_id:
            return None
        del self.proofs[token_hash]
        return expires_at


@dataclass
class FakeJob:
    """Job of `InMemoryJobs`."""

    id: uuid.UUID
    kind: str
    payload: JobPayload
    run_at: datetime
    status: JobStatus = JobStatus.QUEUED
    attempts: int = 0
    last_error: str | None = None
    workspace_id: uuid.UUID | None = None


@dataclass
class InMemoryJobs:
    """Queue of jobs in a list, in the order they were added."""

    jobs: list[FakeJob] = field(default_factory=list)
    held: set[uuid.UUID] = field(default_factory=set)
    """Ids of the jobs that a dispatcher runs meanwhile."""

    async def enqueue(
        self,
        *,
        kind: str,
        payload: JobPayload,
        run_at: datetime,
        workspace_id: uuid.UUID | None = None,
    ) -> None:
        self.jobs.append(
            FakeJob(
                id=uuid.uuid4(),
                kind=kind,
                payload=payload,
                run_at=run_at,
                workspace_id=workspace_id,
            )
        )

    async def cancel_queued(
        self, *, kind: str, workspace_id: uuid.UUID, matching: JobPayload
    ) -> None:
        self.jobs = [
            job
            for job in self.jobs
            if not (
                job.kind == kind
                and job.workspace_id == workspace_id
                and job.status is JobStatus.QUEUED
                and matching.items() <= job.payload.items()
            )
        ]

    async def reschedule_queued(
        self, *, kind: str, workspace_id: uuid.UUID, matching: JobPayload, run_at: datetime
    ) -> bool:
        queued = [
            job
            for job in self.jobs
            if job.kind == kind
            and job.workspace_id == workspace_id
            and job.status is JobStatus.QUEUED
            and matching.items() <= job.payload.items()
        ]
        if any(job.id in self.held for job in queued):
            return False
        for job in queued:
            job.run_at = run_at
        return True

    async def take_next_due(self, *, kinds: Collection[str], now: datetime) -> StoredJob | None:
        due = [
            job
            for job in self.jobs
            if job.status == JobStatus.QUEUED and job.kind in kinds and job.run_at <= now
        ]
        job = min(due, key=lambda job: job.run_at, default=None)
        if job is None:
            return None
        return StoredJob(
            id=job.id,
            kind=job.kind,
            payload=dict(job.payload),
            attempts=job.attempts,
            workspace_id=job.workspace_id,
        )

    async def mark_done(self, *, job_id: uuid.UUID, payload: JobPayload) -> None:
        job = self.by_id(job_id)
        job.status, job.attempts, job.payload = JobStatus.DONE, job.attempts + 1, payload

    async def mark_failed(
        self, *, job_id: uuid.UUID, error: str, payload: JobPayload | None = None
    ) -> None:
        job = self.by_id(job_id)
        job.status, job.attempts, job.last_error = JobStatus.FAILED, job.attempts + 1, error
        if payload is not None:
            job.payload = payload

    async def retry(self, *, job_id: uuid.UUID, run_at: datetime, error: str) -> None:
        job = self.by_id(job_id)
        job.attempts, job.run_at, job.last_error = job.attempts + 1, run_at, error

    async def due_times_until(self, *, kinds: Collection[str], until: datetime) -> list[datetime]:
        return sorted(
            {
                job.run_at
                for job in self.jobs
                if job.status == JobStatus.QUEUED and job.kind in kinds and job.run_at <= until
            }
        )

    def by_id(self, job_id: uuid.UUID) -> FakeJob:
        """Return the job of an id."""
        return next(job for job in self.jobs if job.id == job_id)


@dataclass
class InMemoryWaitingEmails:
    """Queued e-mails of `InMemoryJobs`, as the deletion of an account settles them."""

    queue: InMemoryJobs

    async def hold_about(
        self, *, user_id: uuid.UUID, email: str, workspace_ids: Collection[uuid.UUID]
    ) -> dict[uuid.UUID, JobPayload]:
        values = {str(user_id), email}
        return {
            job.id: dict(job.payload)
            for job in self.queue.jobs
            if job.kind == "send_email"
            and job.status is JobStatus.QUEUED
            and (job.workspace_id in workspace_ids or values & set(map(str, job.payload.values())))
        }

    async def drop(self, job_id: uuid.UUID) -> None:
        self.queue.jobs = [job for job in self.queue.jobs if job.id != job_id]

    async def rewrite(self, *, job_id: uuid.UUID, payload: JobPayload) -> None:
        self.queue.by_id(job_id).payload = payload


@dataclass
class InMemoryAttempts:
    """Attempts in a list: kind, key hash and time."""

    attempts: list[tuple[AttemptKind, str, datetime]] = field(default_factory=list)

    def count(self, kind: AttemptKind) -> int:
        """Return how many attempts of a kind are stored."""
        return sum(1 for attempt in self.attempts if attempt[0] == kind)

    async def summarize(
        self, *, kind: AttemptKind, key_hash: str, since: datetime
    ) -> AttemptSummary:
        times = [t for k, h, t in self.attempts if k == kind and h == key_hash and t > since]
        return AttemptSummary(count=len(times), oldest=min(times, default=None))

    async def record(self, *, kind: AttemptKind, key_hash: str, now: datetime) -> None:
        self.attempts.append((kind, key_hash, now))

    async def clear(self, *, kind: AttemptKind, key_hash: str) -> None:
        self.attempts = [a for a in self.attempts if (a[0], a[1]) != (kind, key_hash)]

    async def forget_before(self, before: datetime) -> None:
        self.attempts = [a for a in self.attempts if a[2] >= before]


@dataclass
class CountingUnitOfWork:
    """Transaction that counts its commits."""

    commits: int = 0

    async def commit(self) -> None:
        self.commits += 1


@dataclass
class FakeServices:
    """Doubles of a test, and the services of the use cases built on them."""

    accounts: InMemoryAccounts = field(default_factory=InMemoryAccounts)
    sessions: InMemorySessions = field(default_factory=InMemorySessions)
    attempts: InMemoryAttempts = field(default_factory=InMemoryAttempts)
    jobs: InMemoryJobs = field(default_factory=InMemoryJobs)
    passwords: PlainPasswordHasher = field(default_factory=PlainPasswordHasher)
    clock: FixedClock = field(default_factory=FixedClock)
    unit_of_work: CountingUnitOfWork = field(default_factory=CountingUnitOfWork)
    access_tokens: FakeAccessTokens = field(default_factory=FakeAccessTokens)
    attempt_limits: Mapping[AttemptKind, AttemptLimit] = field(
        default_factory=lambda: ATTEMPT_LIMITS
    )
    password_resets: InMemoryPasswordResets = field(init=False)
    deletion_proofs: InMemoryDeletionProofs = field(default_factory=InMemoryDeletionProofs)

    def __post_init__(self) -> None:
        self.password_resets = InMemoryPasswordResets(accounts=self.accounts)

    @property
    def services(self) -> AuthServices:
        """Services of the use cases, on these doubles."""
        return AuthServices(
            accounts=self.accounts,
            sessions=self.sessions,
            password_resets=self.password_resets,
            deletion_proofs=self.deletion_proofs,
            attempts=self.attempts,
            jobs=self.jobs,
            passwords=self.passwords,
            access_tokens=self.access_tokens,
            clock=self.clock,
            unit_of_work=self.unit_of_work,
            attempt_limits=self.attempt_limits,
        )
