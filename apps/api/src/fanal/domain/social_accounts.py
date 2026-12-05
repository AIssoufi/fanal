"""Social networks that Fanal publishes to, and the accounts connected to them."""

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
