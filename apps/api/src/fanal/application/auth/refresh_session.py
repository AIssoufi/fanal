"""Renewal of a session: its refresh token is replaced by a new one, with a new access token."""

import logging

from fanal.application.auth.errors import InvalidSessionError
from fanal.application.auth.ports import AuthServices, SessionGrant
from fanal.application.auth.sessions import SessionStart, hash_refresh_token, open_session
from fanal.domain.demo import is_demo_visitor

logger = logging.getLogger(__name__)


async def refresh_session(*, refresh_token: str | None, services: AuthServices) -> SessionGrant:
    """Replace a valid refresh token, keeping the choice of the user to stay signed in.

    A refresh token serves once. When one that was already replaced comes back, someone else
    may hold a copy of it: every session of the user closes, theirs included. The shared demo
    account closes only that session, so that one visitor never signs the others out. A token
    closed by a sign-out is only refused.

    Raises:
        InvalidSessionError: When the token is missing, unknown, expired or no longer valid.
    """
    if not refresh_token:
        raise InvalidSessionError
    now = services.clock.now()
    session = await services.sessions.find_for_update(hash_refresh_token(refresh_token))
    if session is None:
        raise InvalidSessionError

    if session.replaced_at is not None:
        user = await services.accounts.find_user_by_id(session.user_id)
        is_shared_account = user is not None and is_demo_visitor(user.email)
        if is_shared_account:
            logger.warning("Reuse of a replaced refresh token of the demo: closing its session.")
            await services.sessions.revoke_session(session_id=session.session_id, now=now)
        else:
            logger.warning("Reuse of a replaced refresh token: closing every session of the user.")
            await services.sessions.revoke_all(user_id=session.user_id, now=now)
        await services.unit_of_work.commit()
        raise InvalidSessionError

    if session.revoked_at is not None or session.expires_at <= now:
        raise InvalidSessionError

    identity = await services.accounts.find_identity(session.user_id)
    if identity is None:
        await services.sessions.revoke(session_id=session.id, now=now)
        await services.unit_of_work.commit()
        raise InvalidSessionError

    await services.sessions.replace(session_id=session.id, now=now)
    grant = await open_session(
        services=services,
        identity=identity,
        persistent=session.persistent,
        now=now,
        session=SessionStart(id=session.session_id, started_at=session.session_started_at),
    )
    await services.unit_of_work.commit()
    return grant
