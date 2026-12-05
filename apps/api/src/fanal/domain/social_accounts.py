"""Social networks that Fanal publishes to, and the accounts connected to them."""

from datetime import datetime
from enum import StrEnum

ACCOUNT_NAME_MAX_LENGTH = 120
"""Longest display name or handle of a social account."""


class Network(StrEnum):
    """Social network, in the order of the design system (`packages/ui` constants)."""

    FACEBOOK = "facebook"
    LINKEDIN = "linkedin"
    YOUTUBE = "youtube"
    TIKTOK = "tiktok"
    X = "x"


class AccountStatus(StrEnum):
    """Status of a connected social account."""

    CONNECTED = "connected"
    """Fanal can publish with its token."""
    EXPIRED = "expired"
    """Its token no longer works: the account needs to be reconnected."""


NETWORK_NAMES: dict[Network, str] = {
    Network.FACEBOOK: "Facebook",
    Network.LINKEDIN: "LinkedIn",
    Network.YOUTUBE: "YouTube",
    Network.TIKTOK: "TikTok",
    Network.X: "X",
}
"""Name of each network, as the users read it."""


def is_token_expired(*, expires_at: datetime | None, now: datetime) -> bool:
    """Return whether the token of an account has ended: at its end exactly, it no longer
    works. A token without an end never expires."""
    return expires_at is not None and expires_at <= now


def current_status(
    *, status: AccountStatus, expires_at: datetime | None, now: datetime
) -> AccountStatus:
    """Return the status of an account now: expired once its token has ended, whatever the
    status it was saved with."""
    if is_token_expired(expires_at=expires_at, now=now):
        return AccountStatus.EXPIRED
    return status
