"""Sessions of the users: how long their tokens last.

A session hands out two tokens. The access token, short-lived, goes with each call of the API;
the refresh token, kept in a cookie that scripts cannot read, gets a new access token when the
previous one expires. Each renewal replaces the refresh token and pushes its expiry back, so that
only a long inactivity closes the session.
"""

from datetime import timedelta

ACCESS_TOKEN_LIFETIME = timedelta(minutes=15)
"""Lifetime of an access token, which the web app keeps in memory only."""

PERSISTENT_SESSION_LIFETIME = timedelta(days=30)
"""Inactivity that closes a session opened with "Rester connecté sur cet ordinateur"."""

BROWSER_SESSION_LIFETIME = timedelta(hours=12)
"""Inactivity that closes any other session, whose cookie also goes when the browser closes."""


def session_lifetime(*, persistent: bool) -> timedelta:
    """Return how long a session lasts without activity, from its last renewal.

    Args:
        persistent: Whether the user chose to stay signed in on this computer.
    """
    return PERSISTENT_SESSION_LIFETIME if persistent else BROWSER_SESSION_LIFETIME
