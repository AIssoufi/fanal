"""Table of the social accounts connected to a workspace."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, ForeignKey, LargeBinary, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from fanal.adapters.database.base import (
    WORKSPACE_COLUMN,
    Base,
    CreatedAtMixin,
    IdMixin,
    TimestampsMixin,
    text_enum,
    workspace_foreign_key,
)
from fanal.adapters.database.models.accounts import TOKEN_HASH_LENGTH
from fanal.domain.social_accounts import ACCOUNT_NAME_MAX_LENGTH, AccountStatus, Network

REDIRECT_URI_MAX_LENGTH = 2048
"""Longest address that a network sends the user back to."""


class SocialAccount(IdMixin, TimestampsMixin, Base):
    """Account of a social network that the workspace publishes to."""

    __tablename__ = "social_accounts"
    __table_args__ = (UniqueConstraint("workspace_id", "network", "handle"),)

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        workspace_foreign_key(), sort_order=WORKSPACE_COLUMN
    )
    """Indexed by the unique constraint, which starts with it."""

    network: Mapped[Network] = mapped_column(text_enum(Network, "network"))
    display_name: Mapped[str] = mapped_column(String(ACCOUNT_NAME_MAX_LENGTH))
    handle: Mapped[str] = mapped_column(String(ACCOUNT_NAME_MAX_LENGTH))
    token_encrypted: Mapped[bytes | None] = mapped_column(LargeBinary)
    """Access token of the network, encrypted with a key kept out of the database (T17)."""
    expires_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    status: Mapped[AccountStatus] = mapped_column(
        text_enum(AccountStatus, "account_status"), server_default=AccountStatus.CONNECTED.value
    )
    settings: Mapped[dict[str, Any]] = mapped_column(JSONB, server_default=text("'{}'::jsonb"))


class AccountConnection(IdMixin, CreatedAtMixin, Base):
    """Connection of a social account on its way to the network and back, found by the hash of
    its state, for ten minutes (T17a). The end of the connection deletes it, whatever its outcome,
    and a new one deletes those that expired."""

    __tablename__ = "account_connections"

    workspace_id: Mapped[uuid.UUID] = mapped_column(
        workspace_foreign_key(), index=True, sort_order=WORKSPACE_COLUMN
    )
    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    """Admin who started it."""
    network: Mapped[Network] = mapped_column(text_enum(Network, "network"))
    account_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("social_accounts.id", ondelete="CASCADE"), index=True
    )
    """Account that it reconnects; none for a new account."""
    state_hash: Mapped[str] = mapped_column(String(TOKEN_HASH_LENGTH), unique=True)
    code_verifier_encrypted: Mapped[bytes] = mapped_column(LargeBinary)
    """PKCE verifier, encrypted with the key of the tokens."""
    redirect_uri: Mapped[str] = mapped_column(String(REDIRECT_URI_MAX_LENGTH))
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), index=True)
