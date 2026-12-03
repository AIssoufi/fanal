"""Sign-out: the session of the refresh token closes."""

from fanal.application.auth.ports import AuthServices
from fanal.application.auth.sessions import hash_refresh_token


async def log_out(*, refresh_token: str | None, services: AuthServices) -> None:
    """Close the session of a refresh token. Without a valid one, there is nothing to close."""
    if not refresh_token:
        return
    session = await services.sessions.find_for_update(hash_refresh_token(refresh_token))
    if session is None or session.revoked_at is not None:
        return
    await services.sessions.revoke(session_id=session.id, now=services.clock.now())
    await services.unit_of_work.commit()
