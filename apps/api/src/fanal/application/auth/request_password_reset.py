"""Request of a password reset link, sent by e-mail to a user who forgot their password."""

from dataclasses import dataclass

from fanal.application.auth.attempts import (
    AttemptKey,
    ensure_attempts_allowed,
    record_attempts,
)
from fanal.application.auth.ports import AuthServices
from fanal.application.auth.tokens import draw_token, hash_token
from fanal.application.emails.messages import SEND_EMAIL_JOB, password_reset_payload
from fanal.domain.attempts import AttemptKind
from fanal.domain.demo import is_demo_visitor
from fanal.domain.password_resets import PASSWORD_RESET_LIFETIME
from fanal.domain.users import normalize_email


@dataclass(frozen=True)
class PasswordResetCommand:
    """What the form "Mot de passe oublié" sends."""

    email: str
    client_ip: str | None
    """IP address of the visitor, whose requests are limited; none when unknown."""


def request_keys(*, email: str, client_ip: str | None) -> list[AttemptKey]:
    """Return the keys that a request counts for: the address, and the IP when known."""
    keys = [AttemptKey(AttemptKind.PASSWORD_RESET_BY_EMAIL, email)]
    if client_ip:
        keys.append(AttemptKey(AttemptKind.PASSWORD_RESET_BY_IP, client_ip))
    return keys


async def request_password_reset(*, command: PasswordResetCommand, services: AuthServices) -> None:
    """Send a new password reset link to the account of an address, if there is one.

    The caller learns nothing of whether the account exists: the use case ends the same way.
    The new link replaces those of the account that are still valid, and the e-mail leaves
    through the queue, in the same transaction. The shared demo account gets no link, as if it
    had no account: it keeps its password.

    Raises:
        TooManyAttemptsError: When the address or the IP address asked too often lately.
    """
    now = services.clock.now()
    email = normalize_email(command.email)
    keys = request_keys(email=email, client_ip=command.client_ip)
    await ensure_attempts_allowed(
        log=services.attempts, keys=keys, now=now, limits=services.attempt_limits
    )
    await record_attempts(log=services.attempts, keys=keys, now=now)

    user = await services.accounts.find_user_by_email(email)
    is_resettable = user is not None and not is_demo_visitor(user.email)
    if user is not None and is_resettable:
        token = draw_token()
        await services.password_resets.replace(
            user_id=user.id, token_hash=hash_token(token), expires_at=now + PASSWORD_RESET_LIFETIME
        )
        await services.jobs.enqueue(
            kind=SEND_EMAIL_JOB,
            payload=password_reset_payload(
                to=user.email, recipient_id=user.id, name=user.name, token=token
            ),
            run_at=now,
        )
    await services.unit_of_work.commit()
