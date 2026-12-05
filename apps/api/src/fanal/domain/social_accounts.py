"""Social networks that Fanal publishes to, and the accounts connected to them."""

import re
from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

ACCOUNT_NAME_MAX_LENGTH = 120
"""Longest display name or handle of a social account."""

SLOTS_MAX_COUNT = 12
"""Most usual slots of an account: a few times a day, which the scheduling offers first."""

SIGNATURE_MAX_LENGTH = 200
"""Longest signature of an account, short enough to leave room for a post on X (280)."""

SIGNATURE_SEPARATOR = "\n\n"
"""What sets the signature of an account apart from the text of a post: a blank line."""

TRAILING_BLANKS = " \t\r\n"
"""Spaces and line breaks that a text loses at its end before its signature, as the web app does
(`signText`), so that both count the same characters."""

SLOT_PATTERN = re.compile(r"^([01]\d|2[0-3]):[0-5]\d$")
"""A usual slot: a time of the day at the minute, `HH:MM` on 24 hours, such as `09:30`."""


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
    DISCONNECTED = "disconnected"
    """An admin disconnected it: Fanal forgot its token and lists it no more, but keeps it for
    the posts that went out on it and their statistics, until it is connected again."""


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
    status it was saved with, unless an admin disconnected it."""
    is_disconnected = status is AccountStatus.DISCONNECTED
    if not is_disconnected and is_token_expired(expires_at=expires_at, now=now):
        return AccountStatus.EXPIRED
    return status


@dataclass(frozen=True)
class AccountSettings:
    """Settings of a social account in Fanal, which the network does not know."""

    slots: tuple[str, ...] = ()
    """Usual times of its posts, `HH:MM`, sorted, which the scheduling offers first."""
    signature: str = ""
    """Text added at the end of its posts; empty adds nothing."""
    requires_review: bool = False
    """Whether the posts of the editors on it go through a review."""


def normalize_slots(slots: Iterable[str]) -> tuple[str, ...]:
    """Return usual slots sorted, each once: `HH:MM` sorts as the time of the day."""
    return tuple(sorted(set(slots)))


def normalize_signature(signature: str) -> str:
    """Return a signature without the spaces and line breaks around it: blank adds nothing."""
    return signature.strip()


def sign(*, text: str, signature: str) -> str:
    """Return the text of a post as it goes out on an account: without the spaces and line
    breaks at its end, then a blank line and the signature of the account. A blank signature
    leaves the text as it is.

    Example:
        `sign(text="Live jeudi.\\n", signature="Maison Lumen")` gives
        `"Live jeudi.\\n\\nMaison Lumen"`.
    """
    if signature.strip() == "":
        return text
    return f"{text.rstrip(TRAILING_BLANKS)}{SIGNATURE_SEPARATOR}{signature}"


def settings_of(saved: Mapping[str, object]) -> AccountSettings:
    """Return the settings that an account saved, a missing or malformed value taking its
    default: an account connected before the settings has none."""
    slots = saved.get("slots")
    signature = saved.get("signature")
    requires_review = saved.get("requires_review")
    known_slots = (
        normalize_slots(
            slot for slot in slots if isinstance(slot, str) and SLOT_PATTERN.fullmatch(slot)
        )
        if isinstance(slots, list)
        else ()
    )
    return AccountSettings(
        slots=known_slots[:SLOTS_MAX_COUNT],
        signature=normalize_signature(signature)[:SIGNATURE_MAX_LENGTH]
        if isinstance(signature, str)
        else "",
        requires_review=requires_review if isinstance(requires_review, bool) else False,
    )


def saved_settings(settings: AccountSettings) -> dict[str, object]:
    """Return settings as an account saves them, in JSON."""
    return {
        "slots": list(settings.slots),
        "signature": settings.signature,
        "requires_review": settings.requires_review,
    }
