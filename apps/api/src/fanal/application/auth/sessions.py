"""Opening a session: a new refresh token, stored hashed, and an access token."""

import uuid
from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.ports import AuthServices, SessionGrant, SessionIdentity
from fanal.application.auth.tokens import draw_token, hash_token
from fanal.domain.sessions import ACCESS_TOKEN_LIFETIME, session_lifetime


@dataclass(frozen=True)
class SessionStart:
    """Session that a refresh token belongs to, which the tokens that replace it keep."""

    id: uuid.UUID
    started_at: datetime


def hash_refresh_token(token: str) -> str:
    """Return the SHA-256 of a refresh token, in hexadecimal, as the database stores it."""
    return hash_token(token)


async def open_session(
    *,
    services: AuthServices,
    identity: SessionIdentity,
    persistent: bool,
    now: datetime,
    session: SessionStart | None = None,
) -> SessionGrant:
    """Store a new refresh token of the user and return the tokens of the session.

    Args:
        services: Dependencies of the use case.
        identity: User of the session and their workspace.
        persistent: Whether the session outlives the browser.
        now: Time of the opening, from which the session lasts.
        session: Session that a renewal goes on with; none starts a new one at `now`.
    """
    session = session or SessionStart(id=uuid.uuid4(), started_at=now)
    refresh_token = draw_token()
    expires_at = now + session_lifetime(persistent=persistent)
    await services.sessions.add(
        user_id=identity.user_id,
        token_hash=hash_refresh_token(refresh_token),
        expires_at=expires_at,
        persistent=persistent,
        session_id=session.id,
        session_started_at=session.started_at,
    )
    return SessionGrant(
        access_token=services.access_tokens.issue(
            user_id=identity.user_id, session_id=session.id, now=now
        ),
        access_token_lifetime=ACCESS_TOKEN_LIFETIME,
        refresh_token=refresh_token,
        refresh_token_expires_at=expires_at,
        persistent=persistent,
        identity=identity,
    )
