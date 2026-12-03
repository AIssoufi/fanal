"""In-memory doubles of the interfaces of the authentication, to test the use cases alone."""

import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta

from fanal.application.auth.errors import EmailTakenError
from fanal.application.auth.ports import (
    AttemptSummary,
    AuthServices,
    SessionIdentity,
    StoredSession,
    StoredUser,
)
from fanal.domain.attempts import AttemptKind
from fanal.domain.workspaces import Role

START = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the clock at the start of each test: Thursday 3 December 2026, 10 a.m. in Paris."""

PASSWORD = "Lanterne2026"  # noqa: S105 (password of the accounts of the tests)
"""Password of the accounts that the doubles hold."""

HASH_PREFIX = "hashed:"
"""Start of the hashes of `PlainPasswordHasher`, which keep the password readable."""

OLD_HASH_PREFIX = "old:"
"""Start of a hash made with older settings, which `needs_rehash` reports."""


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
    """Issuer of readable access tokens: the user and the time of issue."""

    def issue(self, *, user_id: uuid.UUID, now: datetime) -> str:
        return f"access:{user_id}:{int(now.timestamp())}"


@dataclass
class FakeUser:
    """User of `InMemoryAccounts`."""

    id: uuid.UUID
    email: str
    name: str
    password_hash: str | None
    workspaces: list[tuple[uuid.UUID, str, Role]] = field(default_factory=list)
    """Workspaces of the user, in the order they joined them: id, name and role."""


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

    def by_id(self, user_id: uuid.UUID) -> FakeUser | None:
        """Return the user of an id, or none."""
        return next((user for user in self.users.values() if user.id == user_id), None)

    async def find_user_by_email(self, email: str) -> StoredUser | None:
        user = self.users.get(email)
        return None if user is None else StoredUser(id=user.id, password_hash=user.password_hash)

    async def create_owner(
        self, *, name: str, email: str, password_hash: str, workspace_name: str
    ) -> SessionIdentity:
        if email in self.users:
            raise EmailTakenError
        user = FakeUser(id=uuid.uuid4(), email=email, name=name, password_hash=password_hash)
        user.workspaces.append((uuid.uuid4(), workspace_name, Role.ADMIN))
        self.users[email] = user
        identity = await self.find_identity(user.id)
        assert identity is not None
        return identity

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
        )

    async def update_password_hash(self, *, user_id: uuid.UUID, password_hash: str) -> None:
        user = self.by_id(user_id)
        assert user is not None
        user.password_hash = password_hash


@dataclass
class FakeSession:
    """Refresh token of `InMemorySessions`."""

    id: uuid.UUID
    user_id: uuid.UUID
    token_hash: str
    expires_at: datetime
    persistent: bool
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
        self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime, persistent: bool
    ) -> None:
        self.sessions.append(
            FakeSession(
                id=uuid.uuid4(),
                user_id=user_id,
                token_hash=token_hash,
                expires_at=expires_at,
                persistent=persistent,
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
        )

    async def revoke(self, *, session_id: uuid.UUID, now: datetime) -> None:
        for session in self.sessions:
            if session.id == session_id and session.revoked_at is None:
                session.revoked_at = now

    async def replace(self, *, session_id: uuid.UUID, now: datetime) -> None:
        for session in self.sessions:
            if session.id == session_id and session.revoked_at is None:
                session.revoked_at = session.replaced_at = now

    async def revoke_all(self, *, user_id: uuid.UUID, now: datetime) -> None:
        for session in self.sessions:
            if session.user_id == user_id and session.revoked_at is None:
                session.revoked_at = now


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
    passwords: PlainPasswordHasher = field(default_factory=PlainPasswordHasher)
    clock: FixedClock = field(default_factory=FixedClock)
    unit_of_work: CountingUnitOfWork = field(default_factory=CountingUnitOfWork)

    @property
    def services(self) -> AuthServices:
        """Services of the use cases, on these doubles."""
        return AuthServices(
            accounts=self.accounts,
            sessions=self.sessions,
            attempts=self.attempts,
            passwords=self.passwords,
            access_tokens=FakeAccessTokens(),
            clock=self.clock,
            unit_of_work=self.unit_of_work,
        )
