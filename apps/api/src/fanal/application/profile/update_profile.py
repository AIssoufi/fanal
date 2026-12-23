"""Changing the name, the address or the time zone of the signed-in user."""

from fanal.application.auth.errors import DemoAccountLockedError, EmailTakenError
from fanal.application.auth.ports import AccessClaims, AuthServices, ProfileChanges
from fanal.application.profile.read_profile import Profile, find_profile, read_profile
from fanal.domain.demo import DemoLock, is_demo_visitor
from fanal.domain.users import normalize_email, normalize_name


def normalize_changes(changes: ProfileChanges) -> ProfileChanges:
    """Return the changes as stored: names without surrounding blanks, addresses in lowercase."""
    return ProfileChanges(
        name=None if changes.name is None else normalize_name(changes.name),
        email=None if changes.email is None else normalize_email(changes.email),
        time_zone=changes.time_zone,
    )


async def update_profile(
    *, caller: AccessClaims, changes: ProfileChanges, services: AuthServices
) -> Profile:
    """Replace the values of the profile of the caller that `changes` gives, already checked
    against the rules of the domain, and return the profile.

    The address changes at once, without a confirmation by e-mail. The shared demo account
    keeps its address: its name and time zone still change.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        DemoAccountLockedError: When the shared demo account asks for another address.
        EmailTakenError: When another account uses the new address.
    """
    current = await find_profile(caller=caller, services=services)
    normalized = normalize_changes(changes)
    new_email = normalized.email if normalized.email != current.email else None
    if new_email is not None and is_demo_visitor(current.email):
        raise DemoAccountLockedError(DemoLock.EMAIL)
    if new_email is not None:
        owner = await services.accounts.find_user_by_email(new_email)
        if owner is not None:
            raise EmailTakenError
    await services.accounts.update_profile(user_id=caller.user_id, changes=normalized)
    await services.unit_of_work.commit()
    return await read_profile(caller=caller, services=services)
