"""Cookie of the refresh token: out of reach of the scripts of the page, sent to `/auth` only."""

from fastapi import Response

from fanal.application.auth.ports import SessionGrant
from fanal.domain.sessions import PERSISTENT_SESSION_LIFETIME

REFRESH_COOKIE_NAME = "fanal_refresh"
"""Name of the cookie."""

REFRESH_COOKIE_PATH = "/auth"
"""Routes that receive the cookie: renewing and closing the session, and nothing else."""

PERSISTENT_COOKIE_MAX_AGE = int(PERSISTENT_SESSION_LIFETIME.total_seconds())
"""Lifetime of the cookie of a session that outlives the browser, in seconds."""


def set_refresh_cookie(response: Response, grant: SessionGrant) -> None:
    """Put the refresh token of a session in its cookie.

    The cookie is `HttpOnly` (no script reads it), `Secure` (HTTPS only, or `localhost`) and
    `SameSite=Lax` (no other site sends it with a request of its own). It lasts until the
    browser closes, unless the user chose to stay signed in.
    """
    response.set_cookie(
        REFRESH_COOKIE_NAME,
        grant.refresh_token,
        max_age=PERSISTENT_COOKIE_MAX_AGE if grant.persistent else None,
        path=REFRESH_COOKIE_PATH,
        secure=True,
        httponly=True,
        samesite="lax",
    )


def clear_refresh_cookie(response: Response) -> None:
    """Ask the browser to drop the cookie of the refresh token."""
    response.delete_cookie(
        REFRESH_COOKIE_NAME,
        path=REFRESH_COOKIE_PATH,
        secure=True,
        httponly=True,
        samesite="lax",
    )
