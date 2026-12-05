"""Session of the shared demo account, which "Essayer la démo" opens without a password."""

from dataclasses import dataclass

from fanal.application.auth.attempts import (
    AttemptKey,
    ensure_attempts_allowed,
    record_attempts,
)
from fanal.application.auth.errors import DemoUnavailableError
from fanal.application.auth.ports import AuthServices, SessionGrant
from fanal.application.auth.sessions import open_session
from fanal.domain.attempts import AttemptKind
from fanal.domain.demo import DEMO_VISITOR_EMAIL


@dataclass(frozen=True)
class DemoSessionCommand:
    """What the button "Essayer la démo" sends: nothing but where it comes from."""

    client_ip: str | None
    """IP address of the visitor, whose demo sessions are limited; none when unknown."""


async def open_demo_session(*, command: DemoSessionCommand, services: AuthServices) -> SessionGrant:
    """Open a session of the shared demo account in the Maison Lumen workspace, which ends with
    the browser.

    Every visitor shares the account. Each opening counts against the limit of the IP address,
    even when the demo is missing.

    Raises:
        TooManyAttemptsError: When the IP address opened too many demo sessions lately.
        DemoUnavailableError: When the demo account is missing or belongs to no workspace.
    """
    now = services.clock.now()
    keys = (
        [AttemptKey(AttemptKind.DEMO_SESSION_BY_IP, command.client_ip)] if command.client_ip else []
    )
    await ensure_attempts_allowed(
        log=services.attempts, keys=keys, now=now, limits=services.attempt_limits
    )
    await record_attempts(log=services.attempts, keys=keys, now=now)

    visitor = await services.accounts.find_user_by_email(DEMO_VISITOR_EMAIL)
    identity = None if visitor is None else await services.accounts.find_identity(visitor.id)
    if identity is None:
        await services.unit_of_work.commit()
        raise DemoUnavailableError
    grant = await open_session(services=services, identity=identity, persistent=False, now=now)
    await services.unit_of_work.commit()
    return grant
