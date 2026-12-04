"""Choosing a new password with a password reset link."""

from dataclasses import dataclass

from fanal.application.auth.attempts import AttemptKey
from fanal.application.auth.ports import AuthServices
from fanal.application.auth.read_password_reset import ensure_valid_link
from fanal.application.auth.tokens import hash_token
from fanal.domain.attempts import AttemptKind


@dataclass(frozen=True)
class PasswordResetConfirmation:
    """What the form "Nouveau mot de passe" sends, the password already checked against the
    rules of the domain."""

    token: str
    """Token of the link, from the address of the page."""
    password: str


async def reset_password(*, command: PasswordResetConfirmation, services: AuthServices) -> None:
    """Replace the password of the account of a valid link, then close all its sessions.

    The link and the other links of the account stop working, and the failed sign-ins of the
    address are forgotten, so that the user can sign in at once.

    Raises:
        InvalidResetLinkError: When the link is unknown, used, replaced or expired.
    """
    now = services.clock.now()
    found = await services.password_resets.find_for_update(hash_token(command.token))
    reset = ensure_valid_link(reset=found, now=now)

    await services.accounts.change_password(
        user_id=reset.user_id,
        password_hash=await services.passwords.hash(command.password),
        now=now,
    )
    await services.password_resets.delete_for_user(reset.user_id)
    await services.sessions.revoke_all(user_id=reset.user_id, now=now)
    failures = AttemptKey(AttemptKind.LOGIN_FAILURE_BY_EMAIL, reset.email)
    await services.attempts.clear(kind=failures.kind, key_hash=failures.key_hash)
    await services.unit_of_work.commit()
