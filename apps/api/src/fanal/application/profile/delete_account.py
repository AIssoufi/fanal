"""Deleting the account of the signed-in user: what they lose, then the deletion itself, once they
proved who they are."""

from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.attempts import AttemptKey
from fanal.application.auth.deletion_proof import use_deletion_proof
from fanal.application.auth.errors import (
    DeletionPasswordError,
    DemoAccountDeletionError,
    InvalidAccessTokenError,
    NoWorkspaceError,
    WrongPasswordError,
)
from fanal.application.auth.ports import AccessClaims, AuthServices, StoredProfile
from fanal.application.emails.former_members import LeavingPerson, settle_emails_of_leaver
from fanal.application.media.files import enqueue_file_deletions
from fanal.application.profile.check_password import check_password
from fanal.application.profile.ports import DeletionServices, Place
from fanal.application.profile.read_profile import find_profile
from fanal.application.team.errors import LastAdminError
from fanal.domain.attempts import AttemptKind
from fanal.domain.demo import is_demo_visitor

ONLY_MEMBER = 1
"""Members of a workspace that leaves with its last one."""


@dataclass(frozen=True)
class AccountDeletion:
    """What the dialog "Supprimer votre compte ?" sends: one of the two proofs is enough."""

    password: str | None
    """Password of the account; none when the user confirmed with Google."""
    proof: str | None
    """Token of the proof from Google, from its cookie; none without one."""
    client_ip: str | None
    """IP address of the caller, whose failures are limited; none when unknown."""


async def read_deletion(*, caller: AccessClaims, services: DeletionServices) -> Place:
    """Return the place of the caller in their workspace, which tells what their deletion removes,
    and whether they must hand the role of admin over first.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    await find_profile(caller=caller, services=services.auth)
    places = await services.departures.list_places(caller.user_id)
    if not places:
        raise NoWorkspaceError
    return places[0]


async def find_deletable_profile(*, caller: AccessClaims, auth: AuthServices) -> StoredProfile:
    """Return the profile of a caller who may delete their account, before any proof.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        DemoAccountDeletionError: When the caller is the shared demo account.
    """
    profile = await find_profile(caller=caller, services=auth)
    if is_demo_visitor(profile.email):
        raise DemoAccountDeletionError
    return profile


async def delete_account(
    *, caller: AccessClaims, command: AccountDeletion, services: DeletionServices
) -> None:
    """Delete the account of the caller for good, once they proved who they are.

    Their name, their address, their password, their sessions and their places leave at once. A
    workspace that has other members keeps their posts, without an author; one that has nobody else
    leaves with its posts, its accounts and its media. Everything is in one transaction: a refusal
    deletes nothing.

    The steps follow the order in which the dispatcher locks its rows, jobs first, then posts, then
    accounts, so that the two wait for each other rather than block each other.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        DemoAccountDeletionError: When the caller is the shared demo account.
        TooManyAttemptsError: When the address or the IP address failed too often lately.
        DeletionPasswordError: When the password is wrong.
        DeletionProofMissingError: Without a password nor a proof from Google.
        DeletionProofExpiredError: When the proof from Google is too old.
        LastAdminError: When the caller is the only admin of a workspace with other members.
    """
    auth = services.auth
    now = auth.clock.now()
    profile = await find_deletable_profile(caller=caller, auth=auth)
    await check_identity(profile=profile, command=command, auth=auth, now=now)

    places = await services.departures.hold_places(caller.user_id)
    if any(place.is_only_admin for place in places):
        await auth.unit_of_work.commit()
        raise LastAdminError
    await settle_emails_of_leaver(
        person=LeavingPerson(id=caller.user_id, email=profile.email, name=profile.name),
        workspace_ids=[place.workspace_id for place in places],
        emails=services.waiting_emails,
    )
    for place in places:
        if place.is_alone:
            await delete_empty_workspace(place=place, services=services, now=now)
    await forget_attempts(profile=profile, auth=auth)
    is_deleted = await services.departures.delete_account(
        user_id=caller.user_id, email=profile.email
    )
    if not is_deleted:
        raise InvalidAccessTokenError("The access token names no account.")
    await auth.unit_of_work.commit()


async def check_identity(
    *, profile: StoredProfile, command: AccountDeletion, auth: AuthServices, now: datetime
) -> None:
    """Check that the caller is the owner of the account: with their password when they give one, or
    else with Google. An account without a password only has Google.

    Raises:
        TooManyAttemptsError: When the address or the IP address failed too often lately.
        DeletionPasswordError: When the password is wrong.
        DeletionProofMissingError: Without a password nor a proof from Google.
        DeletionProofExpiredError: When the proof from Google is too old.
    """
    if command.password is None or not profile.has_password:
        await use_deletion_proof(user_id=profile.user_id, token=command.proof, auth=auth, now=now)
        return
    try:
        await check_password(
            user_id=profile.user_id,
            email=profile.email,
            password=command.password,
            client_ip=command.client_ip,
            services=auth,
            now=now,
        )
    except WrongPasswordError as error:
        raise DeletionPasswordError from error


async def delete_empty_workspace(
    *, place: Place, services: DeletionServices, now: datetime
) -> None:
    """Delete a workspace whose only member leaves, and queue the deletion of its files.

    Raises:
        LastAdminError: When someone joined it meanwhile, and would be left without an admin.
    """
    members = await services.departures.hold_workspace(place.workspace_id)
    if members > ONLY_MEMBER:
        raise LastAdminError
    await enqueue_file_deletions(
        keys=await services.departures.list_file_keys(place.workspace_id),
        queue=services.auth.jobs,
        now=now,
    )
    await services.departures.delete_workspace(place.workspace_id)


async def forget_attempts(*, profile: StoredProfile, auth: AuthServices) -> None:
    """Forget the attempts counted for an account or its address: only their hash is stored, but it
    still tells whether an address had an account."""
    for key in (
        AttemptKey(AttemptKind.LOGIN_FAILURE_BY_EMAIL, profile.email),
        AttemptKey(AttemptKind.PASSWORD_RESET_BY_EMAIL, profile.email),
        AttemptKey(AttemptKind.ACCESS_REQUEST_BY_USER, str(profile.user_id)),
    ):
        await auth.attempts.clear(kind=key.kind, key_hash=key.key_hash)
