"""What the use cases of the authentication need from the outside, as interfaces.

The adapters implement them with Postgres, Argon2 and JWT; the tests may give simpler ones. The
records below are what these interfaces exchange: plain data, without any database object.
"""

import uuid
from dataclasses import dataclass
from datetime import datetime, timedelta
from typing import Protocol

from fanal.domain.attempts import AttemptKind
from fanal.domain.workspaces import Role


@dataclass(frozen=True)
class StoredUser:
    """User found by their e-mail address, with what signing in checks."""

    id: uuid.UUID
    password_hash: str | None
    """Argon2id hash; none for an account that signs in another way."""


@dataclass(frozen=True)
class SessionIdentity:
    """Who a session belongs to, and the workspace that it opens on."""

    user_id: uuid.UUID
    email: str
    name: str
    workspace_id: uuid.UUID
    workspace_name: str
    role: Role


@dataclass(frozen=True)
class StoredSession:
    """Session found by the hash of its refresh token."""

    id: uuid.UUID
    user_id: uuid.UUID
    expires_at: datetime
    revoked_at: datetime | None
    """When the token was replaced or the session closed; none while it is valid."""
    replaced_at: datetime | None
    """When a renewal replaced the token; none if it was not replaced."""
    persistent: bool


@dataclass(frozen=True)
class AttemptSummary:
    """Attempts of one key inside a window."""

    count: int
    oldest: datetime | None
    """Time of the oldest one; none when there is none."""


@dataclass(frozen=True)
class SessionGrant:
    """Tokens of a session that just opened or was renewed, with who it belongs to."""

    access_token: str
    access_token_lifetime: timedelta
    refresh_token: str
    """Refresh token in clear, for the cookie only: the database keeps its hash."""
    refresh_token_expires_at: datetime
    persistent: bool
    """Whether the cookie outlives the browser."""
    identity: SessionIdentity


class Clock(Protocol):
    """Current time, which the tests can fix."""

    def now(self) -> datetime:
        """Return the current time, with its time zone."""
        ...


class PasswordHasher(Protocol):
    """Hashes the passwords, and checks a password against a hash."""

    async def hash(self, password: str) -> str:
        """Return the hash of `password`, to store."""
        ...

    async def verify(self, *, password_hash: str | None, password: str) -> bool:
        """Tell whether `password` matches `password_hash`.

        Without a hash, it still takes the time of a check, then answers no: the time of an
        answer must not tell whether an account exists.
        """
        ...

    def needs_rehash(self, password_hash: str) -> bool:
        """Tell whether a hash was made with weaker settings than the current ones."""
        ...


class AccessTokenIssuer(Protocol):
    """Makes the access tokens that the web app sends with each call."""

    def issue(self, *, user_id: uuid.UUID, now: datetime) -> str:
        """Return a signed access token of the user, valid from `now`."""
        ...


class AccountRepository(Protocol):
    """Users and their workspaces."""

    async def find_user_by_email(self, email: str) -> StoredUser | None:
        """Return the user of a normalized address, or none."""
        ...

    async def create_owner(
        self, *, name: str, email: str, password_hash: str, workspace_name: str
    ) -> SessionIdentity:
        """Create a user, their workspace and their admin membership.

        Raises:
            EmailTakenError: When another user has the address.
        """
        ...

    async def find_identity(self, user_id: uuid.UUID) -> SessionIdentity | None:
        """Return the user with the first workspace they joined, or none without any."""
        ...

    async def update_password_hash(self, *, user_id: uuid.UUID, password_hash: str) -> None:
        """Replace the password hash of a user, such as with stronger settings."""
        ...


class SessionRepository(Protocol):
    """Refresh tokens of the open sessions, stored hashed."""

    async def add(
        self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime, persistent: bool
    ) -> None:
        """Store a new refresh token."""
        ...

    async def find_for_update(self, token_hash: str) -> StoredSession | None:
        """Return the session of a token hash, locked until the end of the transaction, so that
        two renewals with the same token run one after the other."""
        ...

    async def revoke(self, *, session_id: uuid.UUID, now: datetime) -> None:
        """Mark one refresh token as no longer valid."""
        ...

    async def replace(self, *, session_id: uuid.UUID, now: datetime) -> None:
        """Mark one refresh token as replaced by a renewal, and so no longer valid."""
        ...

    async def revoke_all(self, *, user_id: uuid.UUID, now: datetime) -> None:
        """Mark every valid refresh token of a user as no longer valid."""
        ...


class AttemptLog(Protocol):
    """Attempts counted against the limits, per kind and hashed key."""

    async def summarize(
        self, *, kind: AttemptKind, key_hash: str, since: datetime
    ) -> AttemptSummary:
        """Return the attempts of a key made after `since`."""
        ...

    async def record(self, *, kind: AttemptKind, key_hash: str, now: datetime) -> None:
        """Count one attempt of a key."""
        ...

    async def clear(self, *, kind: AttemptKind, key_hash: str) -> None:
        """Forget the attempts of a key, such as the failures of an address that signs in."""
        ...

    async def forget_before(self, before: datetime) -> None:
        """Delete the attempts older than `before`, which no limit counts any more."""
        ...


class UnitOfWork(Protocol):
    """Transaction of a use case."""

    async def commit(self) -> None:
        """Save what the use case changed. A use case that refuses still saves what it counted,
        such as a failed sign-in, before raising its error."""
        ...


@dataclass(frozen=True)
class AuthServices:
    """Everything that the use cases of the authentication depend on."""

    accounts: AccountRepository
    sessions: SessionRepository
    attempts: AttemptLog
    passwords: PasswordHasher
    access_tokens: AccessTokenIssuer
    clock: Clock
    unit_of_work: UnitOfWork
