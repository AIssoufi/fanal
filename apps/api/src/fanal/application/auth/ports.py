"""What the use cases of the authentication need from the outside, as interfaces.

The adapters implement them with Postgres, Argon2 and JWT; the tests may give simpler ones. The
records below are what these interfaces exchange: plain data, without any database object.
"""

import uuid
from collections.abc import Mapping
from dataclasses import dataclass, field
from datetime import datetime, timedelta
from typing import Protocol

from fanal.application.jobs.ports import JobQueue
from fanal.domain.attempts import ATTEMPT_LIMITS, AttemptKind, AttemptLimit
from fanal.domain.workspaces import Role


@dataclass(frozen=True)
class StoredUser:
    """User found by their id or their e-mail address, with what signing in checks."""

    id: uuid.UUID
    email: str
    name: str
    password_hash: str | None
    """Argon2id hash; none for an account that signs in another way."""


@dataclass(frozen=True)
class StoredProfile:
    """What a user tells of themselves on their profile."""

    user_id: uuid.UUID
    email: str
    name: str
    time_zone: str
    """IANA time zone that the dates of the interface follow, such as `Europe/Paris`."""
    password_changed_at: datetime
    """When the user last chose their password; for an account without one, when it was
    created."""
    has_password: bool
    """Whether the user has a password; an account created with Google, or the shared demo
    account, has none."""


@dataclass(frozen=True)
class ProfileChanges:
    """Values of a profile to replace, already normalized; none keeps the current one."""

    name: str | None = None
    email: str | None = None
    time_zone: str | None = None


@dataclass(frozen=True)
class SessionIdentity:
    """Who a session belongs to, and the workspace that it opens on."""

    user_id: uuid.UUID
    email: str
    name: str
    workspace_id: uuid.UUID
    workspace_name: str
    role: Role
    has_password: bool
    """Whether the user has a password; an account created with Google, or the shared demo
    account, has none."""
    requires_review: bool = False
    """Whether the posts of the user go through a review before they go out: an editor's, when an
    admin asked for it."""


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
    session_id: uuid.UUID
    """Session of the token, the same for the tokens that replace it."""
    session_started_at: datetime
    """When the user signed in or up, the same for the tokens that replace it."""


@dataclass(frozen=True)
class AccessClaims:
    """What a valid access token tells: the user who sends it, and the session it comes from."""

    user_id: uuid.UUID
    session_id: uuid.UUID


@dataclass(frozen=True)
class StoredPasswordReset:
    """Password reset link found by the hash of its token, with the user it belongs to."""

    user_id: uuid.UUID
    email: str
    """Current address of the user."""
    expires_at: datetime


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

    def issue(self, *, user_id: uuid.UUID, session_id: uuid.UUID, now: datetime) -> str:
        """Return a signed access token of the user and their session, valid from `now`."""
        ...


class AccessTokens(AccessTokenIssuer, Protocol):
    """Makes the access tokens, and reads those that the calls send."""

    def read(self, token: str, *, now: datetime) -> AccessClaims:
        """Return what a token valid at `now` tells.

        Raises:
            InvalidAccessTokenError: When the token is malformed, forged or expired.
        """
        ...


class AccountRepository(Protocol):
    """Users and their workspaces."""

    async def find_user_by_email(self, email: str) -> StoredUser | None:
        """Return the user of a normalized address, or none."""
        ...

    async def find_user_by_id(self, user_id: uuid.UUID) -> StoredUser | None:
        """Return the user of an id, or none."""
        ...

    async def create_owner(
        self, *, name: str, email: str, password_hash: str | None, workspace_name: str
    ) -> SessionIdentity:
        """Create a user, their workspace and their admin membership. A user without a
        password hash signs in another way, such as with Google.

        Raises:
            EmailTakenError: When another user has the address.
        """
        ...

    async def create_user(self, *, name: str, email: str, password_hash: str) -> uuid.UUID:
        """Create a user who belongs to no workspace yet, such as the guest of an invitation,
        and return their id.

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

    async def change_password(
        self, *, user_id: uuid.UUID, password_hash: str, now: datetime
    ) -> None:
        """Replace the password of a user with a new one, chosen at `now`."""
        ...

    async def find_profile(self, user_id: uuid.UUID) -> StoredProfile | None:
        """Return the profile of a user, or none."""
        ...

    async def update_profile(self, *, user_id: uuid.UUID, changes: ProfileChanges) -> None:
        """Replace the values of a profile that `changes` gives.

        Raises:
            EmailTakenError: When another user has the new address.
        """
        ...


class SessionRepository(Protocol):
    """Refresh tokens of the open sessions, stored hashed."""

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
        """Store a new refresh token of a session."""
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

    async def revoke_all(
        self, *, user_id: uuid.UUID, now: datetime, except_session_id: uuid.UUID | None = None
    ) -> None:
        """Mark every valid refresh token of a user as no longer valid, except those of the
        session `except_session_id` when given."""
        ...

    async def revoke_session(self, *, session_id: uuid.UUID, now: datetime) -> None:
        """Mark every valid refresh token of one session as no longer valid, the session
        `session_id` that renewals keep."""
        ...

    async def find_started_at(self, session_id: uuid.UUID) -> datetime | None:
        """Return when a session started, or none for an unknown one."""
        ...


class PasswordResetRepository(Protocol):
    """Password reset links, stored hashed."""

    async def replace(self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime) -> None:
        """Store a new link of a user, in place of their previous ones."""
        ...

    async def find(self, token_hash: str) -> StoredPasswordReset | None:
        """Return the link of a token hash, or none."""
        ...

    async def find_for_update(self, token_hash: str) -> StoredPasswordReset | None:
        """Return the link of a token hash, locked until the end of the transaction, so that
        two uses of one link run one after the other."""
        ...

    async def delete_for_user(self, user_id: uuid.UUID) -> None:
        """Delete every link of a user."""
        ...


class DeletionProofRepository(Protocol):
    """Proofs with Google of the users who are about to delete their account, stored hashed."""

    async def replace(self, *, user_id: uuid.UUID, token_hash: str, expires_at: datetime) -> None:
        """Store a new proof of a user, in place of their previous ones."""
        ...

    async def take(self, *, user_id: uuid.UUID, token_hash: str) -> datetime | None:
        """Delete the proof of a token hash and return when it expires, or none when this user
        has no such proof: a proof serves once, whatever two requests do with it."""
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
    password_resets: PasswordResetRepository
    deletion_proofs: DeletionProofRepository
    attempts: AttemptLog
    jobs: JobQueue
    passwords: PasswordHasher
    access_tokens: AccessTokenIssuer
    clock: Clock
    unit_of_work: UnitOfWork
    attempt_limits: Mapping[AttemptKind, AttemptLimit] = field(
        default_factory=lambda: ATTEMPT_LIMITS
    )
    """Limit of each kind of attempt, from the settings of the API."""


@dataclass(frozen=True)
class GoogleIdentity:
    """Who Google says signed in, from the identity token that it signed."""

    subject: str
    """Id of the Google account, which never changes (`sub`)."""
    email: str
    email_verified: bool
    """Whether Google checked that the account owns the address."""
    name: str | None = None
    """Full name of the Google account (`name`), or none when Google gives none."""


class GoogleSignInError(Exception):
    """Google refused the code, could not be reached, or gave an identity token that is not
    valid. Its message tells why, for the logs; it never holds a code or a token."""


class GoogleAccounts(Protocol):
    """Google, as the provider of OpenID Connect that signs users in."""

    def authorization_url(
        self,
        *,
        redirect_uri: str,
        state: str,
        nonce: str,
        code_challenge: str,
        login_hint: str | None = None,
    ) -> str:
        """Return the address of Google where the user picks their account, which sends the
        browser back to `redirect_uri` with the state and a code. With `login_hint`, an address,
        Google offers that account first."""
        ...

    async def identity_of(
        self, *, code: str, code_verifier: str, redirect_uri: str, nonce: str, now: datetime
    ) -> GoogleIdentity:
        """Exchange a code with its PKCE verifier, check the identity token that Google answers
        with, and return the identity that it holds.

        Raises:
            GoogleSignInError: When Google refuses the code or cannot be reached, or when the
                token is not signed by Google, not for Fanal, expired at `now`, or of another
                nonce.
        """
        ...


@dataclass(frozen=True)
class PendingGoogleSignIn:
    """A sign-in with Google on its way, from the start until Google sends the browser back."""

    state: str
    """Random value that Google sends back, which ties its answer to this browser."""
    nonce: str
    """Random value that the identity token must hold, which ties it to this sign-in."""
    code_verifier: str
    """PKCE verifier, without which the code is worth nothing."""
    persistent: bool
    """Whether the user chose to stay signed in."""
    return_path: str
    """Page of the web app to open once signed in, such as `/calendrier`."""
    expires_at: datetime
    email: str | None = None
    """Normalized address of the account that signs in again, from the session expired dialog:
    Google must verify that one, or no session opens. None for any account."""
    deleting_user_id: uuid.UUID | None = None
    """User who proves who they are before they delete their account: the end stores their proof
    and opens no session. None for a sign-in."""


class PendingSignInSeal(Protocol):
    """Seals a pending sign-in for the cookie of the browser, which keeps it on the way."""

    def seal(self, pending: PendingGoogleSignIn) -> str:
        """Return the pending sign-in as a value that no one can change without the key."""
        ...

    def unseal(self, value: str, *, now: datetime) -> PendingGoogleSignIn | None:
        """Return the pending sign-in of a sealed value, or none when it was changed, sealed
        with another key, or expired at `now`."""
        ...


@dataclass(frozen=True)
class PendingGoogleSignUp:
    """An address that Google verified without an account of Fanal, waiting for the step of the
    sign-up to create the account."""

    email: str
    """Address that Google verified, normalized."""
    name: str | None
    """Name that Google gave, normalized, or none when it gave none or one that breaks the
    rules of a name: the step then asks for it."""
    persistent: bool
    """Whether the user chose to stay signed in when they started the sign-in with Google."""
    expires_at: datetime


class PendingSignUpSeal(Protocol):
    """Seals a pending sign-up for the cookie of the browser, which keeps it until the account
    is created."""

    def seal(self, pending: PendingGoogleSignUp) -> str:
        """Return the pending sign-up as a value that no one can change without the key."""
        ...

    def unseal(self, value: str, *, now: datetime) -> PendingGoogleSignUp | None:
        """Return the pending sign-up of a sealed value, or none when it was changed, sealed
        with another key, or expired at `now`."""
        ...


@dataclass(frozen=True)
class GoogleSignInServices:
    """What a sign-in with Google needs besides the accounts and the sessions."""

    google: GoogleAccounts
    seal: PendingSignInSeal
    clock: Clock
    sign_up_seal: PendingSignUpSeal
    """Seal of the address that Google verified without an account, for the step of the
    sign-up."""
