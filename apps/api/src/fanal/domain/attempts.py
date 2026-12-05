"""Limits on the attempts to sign in, to sign up, to reset a password and to open the demo,
against password guessing and abuse.

Each kind of attempt is counted per key, an e-mail address or an IP address, over a sliding
window. Once the limit is reached, the next attempt waits until the oldest one of the window
leaves it.
"""

from dataclasses import dataclass
from datetime import datetime, timedelta
from enum import StrEnum


class AttemptKind(StrEnum):
    """What is counted, and per which key."""

    LOGIN_FAILURE_BY_EMAIL = "login_failure_by_email"
    """A wrong password for one address, whoever tries it."""
    LOGIN_FAILURE_BY_IP = "login_failure_by_ip"
    """A failed sign-in from one IP address, whatever the account."""
    SIGNUP_BY_IP = "signup_by_ip"
    """A sign-up from one IP address, whether it succeeds or not."""
    PASSWORD_RESET_BY_EMAIL = "password_reset_by_email"  # noqa: S105 (name of a kind)
    """A request of a password reset link for one address, whether an account has it or not."""
    PASSWORD_RESET_BY_IP = "password_reset_by_ip"  # noqa: S105 (name of a kind)
    """A request of a password reset link from one IP address, whatever the address."""
    ACCESS_REQUEST_BY_USER = "access_request_by_user"
    """A request of the editor role by one member, from the access denied screen."""
    DEMO_SESSION_BY_IP = "demo_session_by_ip"
    """A session of the shared demo account opened from one IP address."""


@dataclass(frozen=True)
class AttemptLimit:
    """Most attempts of a kind that one key may make over a sliding window."""

    count: int
    """Attempts allowed inside the window; the next one waits."""
    window: timedelta
    """Length of the window, which ends at the time of the attempt."""


DEFAULT_SIGNUPS_PER_HOUR = 5
"""Sign-ups that an IP address may make in an hour, unless the settings give another number."""

SIGNUP_WINDOW = timedelta(hours=1)
"""Window over which the sign-ups of an IP address are counted."""

ATTEMPT_LIMITS: dict[AttemptKind, AttemptLimit] = {
    AttemptKind.LOGIN_FAILURE_BY_EMAIL: AttemptLimit(count=5, window=timedelta(minutes=15)),
    AttemptKind.LOGIN_FAILURE_BY_IP: AttemptLimit(count=20, window=timedelta(minutes=15)),
    AttemptKind.SIGNUP_BY_IP: AttemptLimit(count=DEFAULT_SIGNUPS_PER_HOUR, window=SIGNUP_WINDOW),
    # Each request may send an e-mail, and the free offer of Resend sends 100 a day.
    AttemptKind.PASSWORD_RESET_BY_EMAIL: AttemptLimit(count=3, window=timedelta(hours=1)),
    AttemptKind.PASSWORD_RESET_BY_IP: AttemptLimit(count=10, window=timedelta(hours=1)),
    # Each request sends an e-mail to an admin, who needs no more than a reminder or two a day.
    AttemptKind.ACCESS_REQUEST_BY_USER: AttemptLimit(count=3, window=timedelta(days=1)),
    # Each demo session stores a refresh token until the reset of the night; a visitor needs one.
    AttemptKind.DEMO_SESSION_BY_IP: AttemptLimit(count=10, window=timedelta(hours=1)),
}
"""Limit of each kind of attempt, by default."""


def attempt_limits(
    *, signups_per_hour: int = DEFAULT_SIGNUPS_PER_HOUR
) -> dict[AttemptKind, AttemptLimit]:
    """Return the limit of each kind of attempt, with the sign-ups of an IP address allowed in
    an hour.

    Only the server of the user journeys raises that number: their sign-ups and accepted
    invitations all come from one IP address.

    Raises:
        ValueError: When `signups_per_hour` is not a positive number.
    """
    if signups_per_hour < 1:
        raise ValueError(f"An IP address must be able to sign up: {signups_per_hour} an hour.")
    signups = AttemptLimit(count=signups_per_hour, window=SIGNUP_WINDOW)
    return ATTEMPT_LIMITS | {AttemptKind.SIGNUP_BY_IP: signups}


LONGEST_WINDOW = max(limit.window for limit in ATTEMPT_LIMITS.values())
"""Past this age, an attempt counts for no limit and can be forgotten."""

MIN_RETRY_DELAY = timedelta(seconds=1)
"""Shortest wait announced, so that a client never retries at once."""


def retry_delay(
    *, limit: AttemptLimit, count: int, oldest: datetime | None, now: datetime
) -> timedelta | None:
    """Return how long the next attempt must wait, or none when it may go now.

    Args:
        limit: Limit of the kind of attempt.
        count: Attempts of the key inside the window that ends now.
        oldest: Time of the oldest of those attempts; none when there is none.
        now: Time of the new attempt.
    """
    if oldest is None or count < limit.count:
        return None
    return max(oldest + limit.window - now, MIN_RETRY_DELAY)
