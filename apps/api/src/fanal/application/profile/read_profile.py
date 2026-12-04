"""Reading the profile of the signed-in user, with the start of their session."""

from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.errors import InvalidAccessTokenError
from fanal.application.auth.ports import AccessClaims, AuthServices, StoredProfile


@dataclass(frozen=True)
class Profile:
    """Profile of the signed-in user, as the page "Mon profil" shows it."""

    details: StoredProfile
    session_started_at: datetime | None
    """When the session of the caller started; none when it is no longer known."""


async def find_profile(*, caller: AccessClaims, services: AuthServices) -> StoredProfile:
    """Return the profile of the caller.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
    """
    profile = await services.accounts.find_profile(caller.user_id)
    if profile is None:
        raise InvalidAccessTokenError("The access token names no account.")
    return profile


async def read_profile(*, caller: AccessClaims, services: AuthServices) -> Profile:
    """Return the profile of the caller and when their session started.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
    """
    details = await find_profile(caller=caller, services=services)
    started_at = await services.sessions.find_started_at(caller.session_id)
    return Profile(details=details, session_started_at=started_at)
