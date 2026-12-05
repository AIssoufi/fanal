"""Sign-up: a new user, their workspace with them as admin, and their first session."""

from dataclasses import dataclass

from fanal.application.auth.attempts import (
    AttemptKey,
    ensure_attempts_allowed,
    record_attempts,
)
from fanal.application.auth.errors import EmailTakenError
from fanal.application.auth.ports import AuthServices, SessionGrant
from fanal.application.auth.sessions import open_session
from fanal.domain.attempts import AttemptKind
from fanal.domain.users import normalize_email, normalize_name


@dataclass(frozen=True)
class SignUpCommand:
    """What the sign-up form sends, already checked against the rules of the domain."""

    name: str
    email: str
    password: str
    workspace_name: str
    client_ip: str | None
    """IP address of the visitor, whose sign-ups are limited; none when unknown."""


async def sign_up(*, command: SignUpCommand, services: AuthServices) -> SessionGrant:
    """Create the account and its workspace, then open a session that ends with the browser.

    Every sign-up from an IP address counts against its limit, even a refused one.

    Raises:
        TooManyAttemptsError: When the IP address made too many sign-ups lately.
        EmailTakenError: When another account uses the address.
    """
    now = services.clock.now()
    email = normalize_email(command.email)
    keys = [AttemptKey(AttemptKind.SIGNUP_BY_IP, command.client_ip)] if command.client_ip else []
    await ensure_attempts_allowed(
        log=services.attempts, keys=keys, now=now, limits=services.attempt_limits
    )
    await record_attempts(log=services.attempts, keys=keys, now=now)

    if await services.accounts.find_user_by_email(email) is not None:
        await services.unit_of_work.commit()
        raise EmailTakenError

    identity = await services.accounts.create_owner(
        name=normalize_name(command.name),
        email=email,
        password_hash=await services.passwords.hash(command.password),
        workspace_name=normalize_name(command.workspace_name),
    )
    grant = await open_session(services=services, identity=identity, persistent=False, now=now)
    await services.unit_of_work.commit()
    return grant
