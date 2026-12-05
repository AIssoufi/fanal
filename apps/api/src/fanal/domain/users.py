"""People with an account: the rules of their e-mail address, of the names they give and of
their time zone.

The sign-up form of the web app checks the same rules before sending, so that the API refuses
only what a user could not see coming.
"""

import re
from datetime import datetime
from functools import cache
from zoneinfo import ZoneInfo, available_timezones

EMAIL_MAX_LENGTH = 320
"""Longest e-mail address that RFC 5321 allows."""

NAME_MAX_LENGTH = 120
"""Longest name of a person or a workspace."""

EMAIL_PATTERN = re.compile(r"[^\s@]+@[^\s@]+\.[^\s@]+")
"""A complete address: a name, an at sign, then a domain with a dot, such as
`camille@maisonlumen.fr`. The sign-up form tests the same expression; stricter checks would
refuse addresses that the form accepts."""


def normalize_email(email: str) -> str:
    """Return the address as stored: without surrounding blanks, in lowercase.

    Two spellings of one address, such as `Camille@MaisonLumen.fr`, then lead to one account.
    """
    return email.strip().lower()


def is_complete_email(email: str) -> bool:
    """Tell whether a normalized address is complete and not too long."""
    return len(email) <= EMAIL_MAX_LENGTH and EMAIL_PATTERN.fullmatch(email) is not None


def normalize_name(name: str) -> str:
    """Return a name as stored: without surrounding blanks."""
    return name.strip()


def is_valid_name(name: str) -> bool:
    """Tell whether a normalized name is neither empty nor too long."""
    return 0 < len(name) <= NAME_MAX_LENGTH


TIME_ZONE_MAX_LENGTH = 64
"""Longest name of a time zone that a user may choose, as long as its column."""

DEFAULT_TIME_ZONE = "Europe/Paris"
"""Time zone of a new user, which the dates of the interface follow."""


@cache
def known_time_zones() -> frozenset[str]:
    """Return the names of the IANA time zones that the API knows, such as `Europe/Paris`.

    The list comes from the time zone data of the system, read once.
    """
    return frozenset(available_timezones())


def is_known_time_zone(name: str) -> bool:
    """Tell whether a name is an IANA time zone that the API can convert dates to."""
    return len(name) <= TIME_ZONE_MAX_LENGTH and name in known_time_zones()


def start_of_month(*, now: datetime, zone: ZoneInfo) -> datetime:
    """Return midnight of the first day of the month of a time, in a time zone, such as
    1 December 2026 at 00:00 in Paris for any time of December there."""
    local = now.astimezone(zone)
    return local.replace(day=1, hour=0, minute=0, second=0, microsecond=0)


def zone_of(name: str | None) -> ZoneInfo:
    """Return the time zone of a name, or `DEFAULT_TIME_ZONE` for none or an unknown one, such
    as the zone of a deleted author or one the system no longer knows."""
    is_known = name is not None and is_known_time_zone(name)
    return ZoneInfo(name if is_known and name is not None else DEFAULT_TIME_ZONE)
