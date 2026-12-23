"""Routes of the deletion of the account of the signed-in user: what leaves with it, the proof with
Google, and the deletion itself."""

from http import HTTPStatus

from fastapi import APIRouter, Request, Response

from fanal.api.auth.cookies import clear_refresh_cookie
from fanal.api.auth.dependencies import Caller, ClientIp, GoogleServices
from fanal.api.auth.dependencies import Services as AuthServicesDependency
from fanal.api.auth.google_redirects import (
    CALLBACK_ROUTE,
    PROFILE_PAGE,
    clear_deletion_cookie,
    set_google_cookie,
)
from fanal.api.auth.schemas import GoogleAuthorizationResponse
from fanal.api.problems import problem_responses
from fanal.api.profile.dependencies import DeletionProof, Services
from fanal.api.profile.router import SIGNED_IN_DESCRIPTION
from fanal.api.profile.schemas import DeletionPreviewResponse, DeletionRequest
from fanal.application.auth.errors import GoogleSignInUnavailableError
from fanal.application.auth.google_sign_in import begin_google_sign_in
from fanal.application.profile.delete_account import (
    AccountDeletion,
    delete_account,
    find_deletable_profile,
    read_deletion,
)

router = APIRouter(prefix="/me/deletion", tags=["me"])


@router.get(
    "",
    summary="Read what my deletion removes",
    description=(
        "Returns the workspace of the signed-in user and how many other members it has, which the "
        "web app needs to say what leaves with the account and what stays, and whether they must "
        f"hand the role of admin over first. Deletes nothing. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The workspace of the user, and who else is in it.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED, HTTPStatus.FORBIDDEN, HTTPStatus.SERVICE_UNAVAILABLE
    ),
)
async def get_me_deletion(caller: Caller, services: Services) -> DeletionPreviewResponse:
    """Return what the deletion of the caller's account removes."""
    place = await read_deletion(caller=caller, services=services)
    return DeletionPreviewResponse(
        workspace_name=place.workspace_name,
        other_members=place.other_members,
        is_only_admin=place.is_only_admin,
    )


@router.post(
    "/google",
    summary="Prove who I am with Google",
    description=(
        "Starts the proof of a user who deletes their account without typing a password: the API "
        "keeps it in the `fanal_google_sign_in` cookie, as `POST /auth/google` does, and answers "
        "the page of Google, which offers the address of the account first. Google sends the "
        "browser back to `GET /auth/google/callback`, which opens no session: it leads to "
        "`/profil?suppression=confirme` with the proof in the `fanal_deletion_proof` cookie, "
        "valid for five minutes and once, or to the same page with the reason of the refusal. "
        "Deletes nothing. The shared demo account answers 403 `demo-account-locked`; without the "
        f"OAuth client of Google, 503 `google-sign-in-unavailable`. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The page of Google.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED, HTTPStatus.FORBIDDEN, HTTPStatus.SERVICE_UNAVAILABLE
    ),
)
async def post_me_deletion_google(
    request: Request,
    response: Response,
    caller: Caller,
    auth: AuthServicesDependency,
    google: GoogleServices,
) -> GoogleAuthorizationResponse:
    """Keep a new proof with Google in its cookie, and return the page of Google."""
    profile = await find_deletable_profile(caller=caller, auth=auth)
    if google is None:
        raise GoogleSignInUnavailableError
    start = begin_google_sign_in(
        persistent=False,
        return_path=PROFILE_PAGE,
        redirect_uri=str(request.url_for(CALLBACK_ROUTE)),
        services=google,
        email=profile.email,
        deleting_user_id=caller.user_id,
    )
    set_google_cookie(response, start.sealed)
    return GoogleAuthorizationResponse(authorize_url=start.authorization_url)


@router.post(
    "",
    status_code=HTTPStatus.NO_CONTENT,
    summary="Delete my account",
    description=(
        "Deletes the account of the signed-in user for good, with their name, their address, their "
        "password, their sessions and their place in the team, once they proved who they are: with "
        "`password`, or with the `fanal_deletion_proof` cookie that a confirmation with Google "
        "left. A workspace that has other members keeps their posts, without an author, and the "
        "scheduled ones leave as planned. A workspace that has nobody else is deleted with its "
        "posts, its media and its accounts. Every refusal deletes nothing: 422 `wrong_password` "
        "on `password`, which counts as a failed sign-in (429 after too many); 409 "
        "`google-proof-missing` or `google-proof-expired`; 409 `last-admin` for the only admin of "
        "a workspace with other members; 403 `demo-account-locked` for the shared demo account. "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The account is deleted.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_me_deletion(
    body: DeletionRequest,
    response: Response,
    caller: Caller,
    services: Services,
    proof: DeletionProof,
    client_ip: ClientIp,
) -> None:
    """Delete the account of the caller, and drop the cookies of their session."""
    command = AccountDeletion(password=body.password, proof=proof, client_ip=client_ip)
    await delete_account(caller=caller, command=command, services=services)
    clear_refresh_cookie(response)
    clear_deletion_cookie(response)
