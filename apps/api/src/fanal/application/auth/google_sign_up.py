"""Sign-up with Google: the step that follows a sign-in with Google at an address without an
account of Fanal. It reads the address that Google verified, then creates the account without a
password, its workspace with the user as admin, and opens its first session.

The address travels sealed in a cookie of the browser, from the end of the sign-in with Google
(`google_sign_in.py`) until the account is created: nothing is stored meanwhile.
"""

from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.attempts import (
    AttemptKey,
    ensure_attempts_allowed,
    record_attempts,
)
from fanal.application.auth.errors import (
    EmailTakenError,
    GoogleSignUpExpiredError,
    NameRequiredError,
)
from fanal.application.auth.ports import (
    AuthServices,
    PendingGoogleSignUp,
    PendingSignUpSeal,
    SessionGrant,
)
from fanal.application.auth.sessions import open_session
from fanal.domain.attempts import AttemptKind
from fanal.domain.users import normalize_name


@dataclass(frozen=True)
class GoogleSignUpCommand:
    """What the step of the sign-up sends, already checked against the rules of the domain: the
    acceptance of the terms is checked with the body, which refuses a sign-up without it."""

    sealed: str | None
    """Value of the cookie of the sign-up, or none when the browser does not send it."""
    name: str | None
    """Name typed on the step, which counts only when Google gave none."""
    workspace_name: str
    client_ip: str | None
    """IP address of the visitor, whose sign-ups are limited; none when unknown."""


def read_google_sign_up(
    *, sealed: str | None, seal: PendingSignUpSeal, now: datetime
) -> PendingGoogleSignUp:
    """Return the address that Google verified, and the name that it gave, for the step of the
    sign-up.

    Raises:
        GoogleSignUpExpiredError: When the browser sends no seal, or one changed, sealed
            elsewhere or expired at `now`.
    """
    pending = None if sealed is None else seal.unseal(sealed, now=now)
    if pending is None:
        raise GoogleSignUpExpiredError
    return pending


async def finish_google_sign_up(
    *, command: GoogleSignUpCommand, seal: PendingSignUpSeal, services: AuthServices
) -> SessionGrant:
    """Create the account of the address that Google verified, without a password, and its
    workspace, then open a session that lasts as the user chose before going to Google.

    The account takes the name that Google gave, or else the one of the step. Every sign-up from
    an IP address counts against its limit, as `sign_up` does, even a refused one.

    Raises:
        GoogleSignUpExpiredError: When the address of Google is missing or expired.
        NameRequiredError: When Google gave no name and the step sent none.
        TooManyAttemptsError: When the IP address made too many sign-ups lately.
        EmailTakenError: When an account took the address since Google verified it.
    """
    now = services.clock.now()
    pending = read_google_sign_up(sealed=command.sealed, seal=seal, now=now)
    name = pending.name or command.name
    if name is None:
        raise NameRequiredError
    keys = [AttemptKey(AttemptKind.SIGNUP_BY_IP, command.client_ip)] if command.client_ip else []
    await ensure_attempts_allowed(
        log=services.attempts, keys=keys, now=now, limits=services.attempt_limits
    )
    await record_attempts(log=services.attempts, keys=keys, now=now)

    if await services.accounts.find_user_by_email(pending.email) is not None:
        await services.unit_of_work.commit()
        raise EmailTakenError

    identity = await services.accounts.create_owner(
        name=normalize_name(name),
        email=pending.email,
        password_hash=None,
        workspace_name=normalize_name(command.workspace_name),
    )
    grant = await open_session(
        services=services, identity=identity, persistent=pending.persistent, now=now
    )
    await services.unit_of_work.commit()
    return grant
