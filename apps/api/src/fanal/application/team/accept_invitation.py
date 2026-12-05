"""Accepting an invitation: a new account, or the password of the account of the address, then
a session in the workspace."""

import uuid
from dataclasses import dataclass

from fanal.application.auth.attempts import AttemptKey, ensure_attempts_allowed, record_attempts
from fanal.application.auth.errors import InvalidCredentialsError
from fanal.application.auth.login import failure_keys
from fanal.application.auth.ports import SessionGrant, StoredUser
from fanal.application.auth.sessions import open_session
from fanal.application.team.errors import (
    AcceptanceIssue,
    AlreadyMemberError,
    InvalidAcceptanceError,
    MemberElsewhereError,
)
from fanal.application.team.ports import StoredInvitation, TeamServices
from fanal.application.team.read_invitation import find_open_invitation
from fanal.domain.attempts import AttemptKind
from fanal.domain.passwords import broken_password_rules
from fanal.domain.users import NAME_MAX_LENGTH, is_valid_name, normalize_name


@dataclass(frozen=True)
class AcceptanceCommand:
    """What the page of an invitation sends."""

    token: str
    name: str | None
    """First name and last name of a new account; ignored for an account that exists."""
    password: str
    """Password of a new account, or the password of the account of the address."""
    client_ip: str | None
    """IP address of the visitor, whose attempts are limited; none when unknown."""


def new_account_issues(*, name: str | None, password: str) -> list[AcceptanceIssue]:
    """Return the values of a new account that break its rules, as the sign-up names them."""
    issues: list[AcceptanceIssue] = []
    clean_name = normalize_name(name or "")
    if len(clean_name) > NAME_MAX_LENGTH:
        issues.append(AcceptanceIssue("name", "string_too_long", "The name is too long."))
    elif not is_valid_name(clean_name):
        issues.append(AcceptanceIssue("name", "blank_name", "Give a name that is not blank."))
    broken = broken_password_rules(password)
    if broken:
        rules = ", ".join(broken)
        message = f"The password breaks these rules: {rules}."
        issues.append(AcceptanceIssue("password", "password_rules", message))
    return issues


async def create_account(
    *, command: AcceptanceCommand, invitation: StoredInvitation, services: TeamServices
) -> uuid.UUID:
    """Create the account of the address of an invitation, and return its id.

    Raises:
        InvalidAcceptanceError: When the name or the password breaks the rules of an account.
        TooManyAttemptsError: When the IP address made too many sign-ups lately.
        EmailTakenError: When the address got an account meanwhile.
    """
    auth = services.auth
    issues = new_account_issues(name=command.name, password=command.password)
    if issues:
        raise InvalidAcceptanceError(issues)
    now = auth.clock.now()
    keys = [AttemptKey(AttemptKind.SIGNUP_BY_IP, command.client_ip)] if command.client_ip else []
    await ensure_attempts_allowed(log=auth.attempts, keys=keys, now=now, limits=auth.attempt_limits)
    await record_attempts(log=auth.attempts, keys=keys, now=now)
    return await auth.accounts.create_user(
        name=normalize_name(command.name or ""),
        email=invitation.email,
        password_hash=await auth.passwords.hash(command.password),
    )


async def sign_in_account(
    *,
    command: AcceptanceCommand,
    invitation: StoredInvitation,
    user: StoredUser,
    services: TeamServices,
) -> uuid.UUID:
    """Check the password of the account of the address, which must belong to no workspace yet,
    and return its id.

    A failure counts as a failed sign-in, against the address and the IP address.

    Raises:
        TooManyAttemptsError: When the address or the IP address failed too often lately.
        InvalidCredentialsError: When the password does not match.
        AlreadyMemberError: When the account is a member of the workspace already.
        MemberElsewhereError: When the account belongs to another workspace.
    """
    auth = services.auth
    now = auth.clock.now()
    keys = failure_keys(email=user.email, client_ip=command.client_ip)
    await ensure_attempts_allowed(log=auth.attempts, keys=keys, now=now, limits=auth.attempt_limits)
    is_match = await auth.passwords.verify(
        password_hash=user.password_hash, password=command.password
    )
    if user.password_hash is None or not is_match:
        await record_attempts(log=auth.attempts, keys=keys, now=now)
        await auth.unit_of_work.commit()
        raise InvalidCredentialsError
    await auth.attempts.clear(kind=keys[0].kind, key_hash=keys[0].key_hash)
    identity = await auth.accounts.find_identity(user.id)
    if identity is not None:
        if identity.workspace_id == invitation.workspace_id:
            raise AlreadyMemberError
        raise MemberElsewhereError
    return user.id


async def accept_invitation(*, command: AcceptanceCommand, services: TeamServices) -> SessionGrant:
    """Accept an invitation, then open a session in its workspace that ends with the browser.

    An address without an account creates it with a name and a password that follow the rules
    of the sign-up. An address with an account gives its password, as a sign-in does; the
    account must belong to no workspace yet. The person joins the workspace with the role of the
    invitation, whose link then serves no more.

    Raises:
        InvitationNotFoundError: When no invitation has the token, or it was accepted or expired.
        InvalidAcceptanceError: When the name or the password of a new account breaks the rules.
        TooManyAttemptsError: When the address or the IP address tried too often lately.
        InvalidCredentialsError: When the password of the account does not match.
        AlreadyMemberError: When the account is a member of the workspace already.
        MemberElsewhereError: When the account belongs to another workspace.
        EmailTakenError: When the address got an account meanwhile.
    """
    auth = services.auth
    invitation = await find_open_invitation(token=command.token, services=services, for_update=True)
    user = await auth.accounts.find_user_by_email(invitation.email)
    if user is None:
        user_id = await create_account(command=command, invitation=invitation, services=services)
    else:
        user_id = await sign_in_account(
            command=command, invitation=invitation, user=user, services=services
        )
    now = auth.clock.now()
    await services.team.add_member(
        workspace_id=invitation.workspace_id,
        user_id=user_id,
        role=invitation.role,
        requires_review=invitation.requires_review,
    )
    await services.invitations.mark_accepted(invitation_id=invitation.id, now=now)
    identity = await auth.accounts.find_identity(user_id)
    if identity is None:
        raise RuntimeError("The member of the invitation has no workspace.")
    grant = await open_session(services=auth, identity=identity, persistent=False, now=now)
    await auth.unit_of_work.commit()
    return grant
