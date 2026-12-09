"""Changing the password of the signed-in user, which closes their other sessions."""

import uuid
from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.attempts import ensure_attempts_allowed, record_attempts
from fanal.application.auth.errors import (
    CurrentPasswordMissingError,
    DemoAccountLockedError,
    WrongPasswordError,
)
from fanal.application.auth.login import failure_keys
from fanal.application.auth.ports import AccessClaims, AuthServices
from fanal.application.profile.read_profile import find_profile
from fanal.domain.demo import is_demo_visitor


@dataclass(frozen=True)
class PasswordChange:
    """What the "Mot de passe" card of the profile sends, the new password already checked
    against the rules of the domain."""

    current_password: str | None
    """Password of the account now; none for an account without one, which chooses its first."""
    new_password: str
    client_ip: str | None
    """IP address of the caller, whose failures are limited; none when unknown."""


async def change_password(
    *, caller: AccessClaims, command: PasswordChange, services: AuthServices
) -> None:
    """Replace the password of the caller, then close every session of theirs but the one of the
    call.

    An account with a password must give it first, and a wrong one counts as a failed sign-in of
    the address and of the IP address, so that a stolen access token does not let anyone guess
    the password. An account without one, created with Google, chooses its first password
    without it: nothing to guess, so no attempt counts.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        DemoAccountLockedError: When the caller is the shared demo account.
        CurrentPasswordMissingError: When the account has a password and none is given.
        TooManyAttemptsError: When the address or the IP address failed too often lately.
        WrongPasswordError: When the current password is wrong.
    """
    now = services.clock.now()
    profile = await find_profile(caller=caller, services=services)
    if is_demo_visitor(profile.email):
        raise DemoAccountLockedError
    if profile.has_password:
        await check_current_password(
            user_id=caller.user_id,
            email=profile.email,
            command=command,
            services=services,
            now=now,
        )

    await services.accounts.change_password(
        user_id=caller.user_id,
        password_hash=await services.passwords.hash(command.new_password),
        now=now,
    )
    await services.sessions.revoke_all(
        user_id=caller.user_id, now=now, except_session_id=caller.session_id
    )
    await services.unit_of_work.commit()


async def check_current_password(
    *,
    user_id: uuid.UUID,
    email: str,
    command: PasswordChange,
    services: AuthServices,
    now: datetime,
) -> None:
    """Check the current password that a change gives, as a sign-in checks a password, then
    forget the failures of the address.

    Raises:
        CurrentPasswordMissingError: When the change gives none; no attempt counts.
        TooManyAttemptsError: When the address or the IP address failed too often lately.
        WrongPasswordError: When it is wrong; the failure counts, and is committed.
    """
    if command.current_password is None:
        raise CurrentPasswordMissingError
    keys = failure_keys(email=email, client_ip=command.client_ip)
    await ensure_attempts_allowed(
        log=services.attempts, keys=keys, now=now, limits=services.attempt_limits
    )

    user = await services.accounts.find_user_by_id(user_id)
    password_hash = user.password_hash if user else None
    is_match = await services.passwords.verify(
        password_hash=password_hash, password=command.current_password
    )
    if not is_match:
        await record_attempts(log=services.attempts, keys=keys, now=now)
        await services.unit_of_work.commit()
        raise WrongPasswordError

    await services.attempts.clear(kind=keys[0].kind, key_hash=keys[0].key_hash)
