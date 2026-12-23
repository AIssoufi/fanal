"""Changing the password of the signed-in user, which closes their other sessions."""

from dataclasses import dataclass

from fanal.application.auth.errors import CurrentPasswordMissingError, DemoAccountLockedError
from fanal.application.auth.ports import AccessClaims, AuthServices
from fanal.application.profile.check_password import check_password
from fanal.application.profile.read_profile import find_profile
from fanal.domain.demo import DemoLock, is_demo_visitor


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

    An account with a password must give it first, and a wrong one counts as a failed sign-in: see
    `check_password`. An account without one, created with Google, chooses its first password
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
        raise DemoAccountLockedError(DemoLock.PASSWORD)
    if profile.has_password:
        if command.current_password is None:
            raise CurrentPasswordMissingError
        await check_password(
            user_id=caller.user_id,
            email=profile.email,
            password=command.current_password,
            client_ip=command.client_ip,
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
