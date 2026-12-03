"""Opening a session: a new refresh token, stored hashed, and an access token."""

import hashlib
import secrets
from datetime import datetime

from fanal.application.auth.ports import AuthServices, SessionGrant, SessionIdentity
from fanal.domain.sessions import ACCESS_TOKEN_LIFETIME, session_lifetime

REFRESH_TOKEN_BYTES = 32
"""Random bytes of a refresh token: 256 bits, which no one can guess."""


def hash_refresh_token(token: str) -> str:
    """Return the SHA-256 of a refresh token, in hexadecimal, as the database stores it.

    A fast hash is enough: the token is random and long, unlike a password.
    """
    return hashlib.sha256(token.encode()).hexdigest()


async def open_session(
    *, services: AuthServices, identity: SessionIdentity, persistent: bool, now: datetime
) -> SessionGrant:
    """Store a new refresh token of the user and return the tokens of the session.

    Args:
        services: Dependencies of the use case.
        identity: User of the session and their workspace.
        persistent: Whether the session outlives the browser.
        now: Time of the opening, from which the session lasts.
    """
    refresh_token = secrets.token_urlsafe(REFRESH_TOKEN_BYTES)
    expires_at = now + session_lifetime(persistent=persistent)
    await services.sessions.add(
        user_id=identity.user_id,
        token_hash=hash_refresh_token(refresh_token),
        expires_at=expires_at,
        persistent=persistent,
    )
    return SessionGrant(
        access_token=services.access_tokens.issue(user_id=identity.user_id, now=now),
        access_token_lifetime=ACCESS_TOKEN_LIFETIME,
        refresh_token=refresh_token,
        refresh_token_expires_at=expires_at,
        persistent=persistent,
        identity=identity,
    )
