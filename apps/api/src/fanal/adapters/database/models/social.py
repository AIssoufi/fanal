"""Table of the social accounts connected to a workspace."""

import uuid
from datetime import datetime
from typing import Any

from sqlalchemy import DateTime, LargeBinary, String, UniqueConstraint, text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from fanal.adapters.database.base import (
    WORKSPACE_COLUMN,
    Base,
    IdMixin,
    TimestampsMixin,
    text_enum,
    workspace_foreign_key,
)
from fanal.domain.social_accounts import AccountStatus, Network

ACCOUNT_NAME_MAX_LENGTH = 120
"""Longest display name or handle of a social account."""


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
