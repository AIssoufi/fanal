"""Checking the password of the signed-in user again, before a change that needs it."""

import uuid
from datetime import datetime

from fanal.application.auth.attempts import ensure_attempts_allowed, record_attempts
from fanal.application.auth.errors import WrongPasswordError
from fanal.application.auth.login import failure_keys
from fanal.application.auth.ports import AuthServices


async def check_password(
    *,
    user_id: uuid.UUID,
    email: str,
    password: str,
    client_ip: str | None,
    services: AuthServices,
    now: datetime,
) -> None:
    """Check the password of a signed-in user as a sign-in checks it, then forget the failures of
    their address.

    A wrong one counts as a failed sign-in of the address and of the IP address, so that a stolen
    access token does not let anyone guess the password.

    Args:
        user_id: User whose password it should be.
        email: Address of the account, whose failures are limited.
        password: Password that the user typed.
        client_ip: IP address of the caller, whose failures are limited; none when unknown.
        services: Services of the authentication.
        now: Time of the check.

    Raises:
        TooManyAttemptsError: When the address or the IP address failed too often lately.
        WrongPasswordError: When it is wrong; the failure counts, and is committed.
    """
    keys = failure_keys(email=email, client_ip=client_ip)
    await ensure_attempts_allowed(
        log=services.attempts, keys=keys, now=now, limits=services.attempt_limits
    )

    user = await services.accounts.find_user_by_id(user_id)
    password_hash = user.password_hash if user else None
    is_match = await services.passwords.verify(password_hash=password_hash, password=password)
    if not is_match:
        await record_attempts(log=services.attempts, keys=keys, now=now)
        await services.unit_of_work.commit()
        raise WrongPasswordError

    await services.attempts.clear(kind=keys[0].kind, key_hash=keys[0].key_hash)
