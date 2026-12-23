"""Tables of the people and their workspaces: workspaces, users, memberships, invitations, the
refresh tokens of their sessions, their password reset links and the attempts to sign in or up."""

import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    String,
    UniqueConstraint,
    false,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from fanal.adapters.database.base import (
    WORKSPACE_COLUMN,
    Base,
    CreatedAtMixin,
    IdMixin,
    TimestampsMixin,
    WorkspaceMixin,
    text_enum,
    workspace_foreign_key,
)
from fanal.domain.attempts import AttemptKind
from fanal.domain.users import (
    DEFAULT_TIME_ZONE,
    EMAIL_MAX_LENGTH,
    NAME_MAX_LENGTH,
    TIME_ZONE_MAX_LENGTH,
)
from fanal.domain.workspaces import Role

TOKEN_HASH_LENGTH = 64
"""Length of a SHA-256 hash in hexadecimal: tokens are stored hashed, never in clear."""

DEFAULT_LOCALE = "fr-FR"
"""Language and formats of a new user."""

LOWERCASE_EMAIL_CHECK = "email = lower(email)"
"""Addresses are stored in lowercase, so that a unique constraint ignores the case."""


class Workspace(IdMixin, TimestampsMixin, Base):
    """Workspace of a brand, such as Maison Lumen: its members, accounts and posts."""

    __tablename__ = "workspaces"

    name: Mapped[str] = mapped_column(String(NAME_MAX_LENGTH))


class User(IdMixin, TimestampsMixin, Base):
    """Person with an account, member of one workspace or more."""

    __tablename__ = "users"
    __table_args__ = (CheckConstraint(LOWERCASE_EMAIL_CHECK, name="email_lowercase"),)

    email: Mapped[str] = mapped_column(String(EMAIL_MAX_LENGTH), unique=True)
    password_hash: Mapped[str | None] = mapped_column(String(255))
    """Argon2id hash; none for an account that signs in another way (ticket T25)."""
    name: Mapped[str] = mapped_column(String(NAME_MAX_LENGTH))
    locale: Mapped[str] = mapped_column(String(16), server_default=DEFAULT_LOCALE)
    timezone: Mapped[str] = mapped_column(
        String(TIME_ZONE_MAX_LENGTH), server_default=DEFAULT_TIME_ZONE
    )
    password_changed_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now()
    )
    """When the user last chose their password: at sign-up, then at each change or reset."""


class Membership(IdMixin, CreatedAtMixin, Base):
    """Place of a user in a workspace: their role, and whether their posts need a review."""

    __tablename__ = "memberships"
    __table_args__ = (UniqueConstraint("workspace_id", "user_id"),)

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        workspace_foreign_key(), sort_order=WORKSPACE_COLUMN
    )
    """Indexed by the unique constraint, which starts with it."""

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[Role] = mapped_column(text_enum(Role, "role"))
    requires_review: Mapped[bool] = mapped_column(Boolean, server_default=false())


class Invitation(IdMixin, CreatedAtMixin, WorkspaceMixin, Base):
    """Invitation to join a workspace, sent by e-mail, valid until it expires or is accepted."""

    __tablename__ = "invitations"
    __table_args__ = (CheckConstraint(LOWERCASE_EMAIL_CHECK, name="email_lowercase"),)

    email: Mapped[str] = mapped_column(String(EMAIL_MAX_LENGTH))
    role: Mapped[Role] = mapped_column(text_enum(Role, "role"))
    requires_review: Mapped[bool] = mapped_column(Boolean, server_default=false())
    token_hash: Mapped[str] = mapped_column(String(TOKEN_HASH_LENGTH), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    invited_by_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), index=True
    )
    accepted_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))


class RefreshToken(IdMixin, CreatedAtMixin, Base):
    """Open session of a user: its renewal token, hashed, until it expires or is revoked."""

    __tablename__ = "refresh_tokens"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    token_hash: Mapped[str] = mapped_column(String(TOKEN_HASH_LENGTH), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    replaced_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    """When a renewal replaced the token, which also revoked it. A replaced token that comes
    back was copied: the API then closes every session of the user."""
    persistent: Mapped[bool] = mapped_column(Boolean, server_default=false())
    """Whether the user chose to stay signed in on this computer: the renewed tokens keep it."""
    session_id: Mapped[uuid.UUID] = mapped_column(index=True)
    """Session that the token belongs to, the same for the tokens that replace it. The access
    tokens carry it, so that a route without the cookie knows the session of its caller."""
    session_started_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    """When the user signed in or up, the same for the tokens that replace it."""


class PasswordReset(IdMixin, CreatedAtMixin, Base):
    """Link sent to a user who forgot their password, hashed, until it is used or expires.

    Using a link deletes those of its user, and a new request replaces them: a link serves once.
    """

    __tablename__ = "password_resets"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    token_hash: Mapped[str] = mapped_column(String(TOKEN_HASH_LENGTH), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class AccountDeletionProof(IdMixin, CreatedAtMixin, Base):
    """Proof with Google that a user is who they are before they delete their account, hashed.

    It serves once: the deletion takes the row, and a new proof replaces those of its user.
    """

    __tablename__ = "account_deletion_proofs"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    token_hash: Mapped[str] = mapped_column(String(TOKEN_HASH_LENGTH), unique=True)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))


class AuthAttempt(IdMixin, Base):
    """Attempt to sign in or to sign up, counted against the limits of `fanal.domain.attempts`.

    The key, an e-mail or an IP address, is stored hashed: the table needs to compare keys, not
    to read them.
    """

    __tablename__ = "auth_attempts"
    __table_args__ = (
        # Counting the attempts of a key reads its latest ones.
        Index("ix_auth_attempts_kind_key_hash_attempted_at", "kind", "key_hash", "attempted_at"),
    )

    kind: Mapped[AttemptKind] = mapped_column(text_enum(AttemptKind, "attempt_kind"))
    key_hash: Mapped[str] = mapped_column(String(TOKEN_HASH_LENGTH))
    attempted_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
    """Time of the attempt; the attempts older than every window are deleted by this index."""
