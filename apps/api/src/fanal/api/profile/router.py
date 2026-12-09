"""Routes of the profile of the signed-in user: reading and changing it, and their password."""

from http import HTTPStatus

from fastapi import APIRouter

from fanal.api.auth.dependencies import Caller, ClientIp, Services
from fanal.api.problems import problem_responses
from fanal.api.profile.schemas import (
    PasswordChangeRequest,
    ProfileResponse,
    ProfileUpdateRequest,
)
from fanal.application.auth.ports import ProfileChanges
from fanal.application.profile.change_password import PasswordChange, change_password
from fanal.application.profile.read_profile import Profile, read_profile
from fanal.application.profile.update_profile import update_profile
from fanal.domain.demo import is_demo_visitor

router = APIRouter(prefix="/me", tags=["me"])

SIGNED_IN_DESCRIPTION = (
    "Needs the access token of a session in `Authorization: Bearer`: without a valid one, 401, "
    "after which the web app renews its session once."
)
"""What every route of the profile asks for, for their descriptions."""


def profile_response(profile: Profile) -> ProfileResponse:
    """Return the body of a profile."""
    details = profile.details
    return ProfileResponse(
        id=details.user_id,
        email=details.email,
        name=details.name,
        time_zone=details.time_zone,
        password_changed_at=details.password_changed_at,
        has_password=details.has_password,
        session_started_at=profile.session_started_at,
        is_demo=is_demo_visitor(details.email),
    )


@router.get(
    "",
    summary="Read my profile",
    description=(
        "Returns the name, the address and the time zone of the signed-in user, whether they "
        "have a password and when they last chose it, and when their session started. "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The profile of the user.",
    responses=problem_responses(HTTPStatus.UNAUTHORIZED, HTTPStatus.SERVICE_UNAVAILABLE),
)
async def get_me(caller: Caller, services: Services) -> ProfileResponse:
    """Return the profile of the caller."""
    return profile_response(await read_profile(caller=caller, services=services))


@router.patch(
    "",
    summary="Change my profile",
    description=(
        "Replaces the name, the address or the time zone of the signed-in user: a field left "
        "out keeps its value. The address changes at once; one that another account uses "
        "answers 409. The shared demo account keeps its address: 403 `demo-account-locked`. "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The profile, changed.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def patch_me(
    body: ProfileUpdateRequest, caller: Caller, services: Services
) -> ProfileResponse:
    """Change the profile of the caller."""
    changes = ProfileChanges(name=body.name, email=body.email, time_zone=body.time_zone)
    return profile_response(await update_profile(caller=caller, changes=changes, services=services))


@router.post(
    "/password",
    status_code=HTTPStatus.NO_CONTENT,
    summary="Change my password",
    description=(
        "Replaces the password of the signed-in user once their current one is checked, then "
        "closes every other session of theirs: the session of the access token stays open. A "
        "missing current password answers 422 `missing` on `current_password`; a wrong one, "
        "422 `wrong_password`, and counts as a failed sign-in: after 5 for the address, or 20 "
        "from an IP address, within 15 minutes, 429. An account without a password, created "
        "with Google, chooses its first one the same way, without a current password. "
        "The shared demo account keeps its password: 403 `demo-account-locked`. "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The password is replaced.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_me_password(
    body: PasswordChangeRequest, caller: Caller, services: Services, client_ip: ClientIp
) -> None:
    """Change the password of the caller."""
    command = PasswordChange(
        current_password=body.current_password,
        new_password=body.new_password,
        client_ip=client_ip,
    )
    await change_password(caller=caller, command=command, services=services)
