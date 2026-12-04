"""Reading a password reset link before using it, so that the page tells whose account it is."""

from datetime import datetime

from fanal.application.auth.errors import InvalidResetLinkError
from fanal.application.auth.ports import AuthServices, StoredPasswordReset
from fanal.application.auth.tokens import hash_token


def ensure_valid_link(*, reset: StoredPasswordReset | None, now: datetime) -> StoredPasswordReset:
    """Return a link that exists and has not expired at `now`.

    Raises:
        InvalidResetLinkError: When the link is unknown, used, replaced or expired.
    """
    if reset is None or reset.expires_at <= now:
        raise InvalidResetLinkError
    return reset


async def read_password_reset(*, token: str, services: AuthServices) -> str:
    """Return the address of the account of a valid link, without using the link.

    Raises:
        InvalidResetLinkError: When the link is unknown, used, replaced or expired.
    """
    reset = await services.password_resets.find(hash_token(token))
    return ensure_valid_link(reset=reset, now=services.clock.now()).email
