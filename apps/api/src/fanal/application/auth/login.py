"""Sign-in with an e-mail address and a password."""

from dataclasses import dataclass

from fanal.application.auth.attempts import (
    AttemptKey,
    ensure_attempts_allowed,
    record_attempts,
)
from fanal.application.auth.errors import InvalidCredentialsError, NoWorkspaceError
from fanal.application.auth.ports import AuthServices, SessionGrant
from fanal.application.auth.sessions import open_session
from fanal.domain.attempts import AttemptKind
from fanal.domain.users import normalize_email


@dataclass(frozen=True)
class LoginCommand:
    """What the sign-in form sends."""

    email: str
    password: str
    persistent: bool
    """Whether "Rester connecté sur cet ordinateur" is ticked."""
    client_ip: str | None
    """IP address of the visitor, whose failures are limited; none when unknown."""


def failure_keys(*, email: str, client_ip: str | None) -> list[AttemptKey]:
    """Return the keys that a failed sign-in counts for: the address, and the IP when known."""
    keys = [AttemptKey(AttemptKind.LOGIN_FAILURE_BY_EMAIL, email)]
    if client_ip:
        keys.append(AttemptKey(AttemptKind.LOGIN_FAILURE_BY_IP, client_ip))
    return keys


async def log_in(*, command: LoginCommand, services: AuthServices) -> SessionGrant:
    """Check the password, then open a session on the first workspace of the user.

    A failure counts against the address and the IP address; a success forgets the failures
    of the address. An unknown address takes as long to refuse as a wrong password.

    Raises:
        TooManyAttemptsError: When the address or the IP address failed too often lately.
        InvalidCredentialsError: When no account matches the address and the password.
        NoWorkspaceError: When the account belongs to no workspace.
    """
    now = services.clock.now()
    email = normalize_email(command.email)
    keys = failure_keys(email=email, client_ip=command.client_ip)
    await ensure_attempts_allowed(
        log=services.attempts, keys=keys, now=now, limits=services.attempt_limits
    )

    user = await services.accounts.find_user_by_email(email)
    password_hash = user.password_hash if user else None
    is_match = await services.passwords.verify(
        password_hash=password_hash, password=command.password
    )
    if user is None or password_hash is None or not is_match:
        await record_attempts(log=services.attempts, keys=keys, now=now)
        await services.unit_of_work.commit()
        raise InvalidCredentialsError

    await services.attempts.clear(kind=keys[0].kind, key_hash=keys[0].key_hash)
    if services.passwords.needs_rehash(password_hash):
        await services.accounts.update_password_hash(
            user_id=user.id, password_hash=await services.passwords.hash(command.password)
        )
    identity = await services.accounts.find_identity(user.id)
    if identity is None:
        await services.unit_of_work.commit()
        raise NoWorkspaceError
    grant = await open_session(
        services=services, identity=identity, persistent=command.persistent, now=now
    )
    await services.unit_of_work.commit()
    return grant
