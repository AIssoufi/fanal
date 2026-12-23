"""Routes of the sign-in with Google: the start, which "Continuer avec Google" calls, the end,
where Google sends the browser back, which answers with a redirect to the web app, and the step
of the sign-up, where an address without an account creates its account."""

from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Query, Request, Response
from fastapi.responses import RedirectResponse

from fanal.api.auth.cookies import set_refresh_cookie
from fanal.api.auth.dependencies import ClientIp, GoogleServices, Services, SignUpSeal
from fanal.api.auth.google_redirects import (
    CALLBACK_ROUTE,
    DELETION_PROVED_VALUE,
    FAILURE_VALUES,
    GOOGLE_COOKIE_NAME,
    SIGN_UP_COOKIE_NAME,
    SIGN_UP_PAGE,
    START_ROUTE,
    UNAVAILABLE_VALUE,
    clear_google_cookie,
    clear_sign_up_cookie,
    deletion_page_of,
    login_page_of,
    return_path_of,
    set_deletion_cookie,
    set_google_cookie,
    set_sign_up_cookie,
    web_page_of,
)
from fanal.api.auth.router import SESSION_DESCRIPTION, session_response
from fanal.api.auth.schemas import (
    GoogleAuthorizationResponse,
    GoogleSignInRequest,
    GoogleSignUpRequest,
    GoogleSignUpResponse,
    SessionResponse,
)
from fanal.api.dependencies import Resources
from fanal.api.problems import problem_responses
from fanal.application.auth.errors import GoogleSignInUnavailableError
from fanal.application.auth.google_sign_in import (
    GoogleCallback,
    GoogleSignInFailure,
    begin_google_sign_in,
    finish_google_sign_in,
    is_deletion_state,
)
from fanal.application.auth.google_sign_up import (
    GoogleSignUpCommand,
    finish_google_sign_up,
    read_google_sign_up,
)

router = APIRouter(prefix="/auth/google", tags=["auth"])


@router.post(
    "",
    name=START_ROUTE,
    summary="Start a sign-in with Google",
    description=(
        'What "Continuer avec Google" calls: the API keeps the sign-in in the '
        "`fanal_google_sign_in` cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, path "
        "`/auth/google`, ten minutes), and answers the page of Google where the user picks "
        "their account, where the web app sends the browser. Google then sends it back to "
        "`GET /auth/google/callback`, with the cookie. With `email`, as the session expired "
        "dialog of an account without a password sends, Google offers that account first, and "
        "the end opens a session only on that address. Needs no access token. Without the OAuth "
        "client of Google (`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`), 503 "
        "`google-sign-in-unavailable`."
    ),
    response_description="The page of Google.",
    responses=problem_responses(HTTPStatus.UNPROCESSABLE_CONTENT, HTTPStatus.SERVICE_UNAVAILABLE),
)
async def start_google_sign_in(
    body: GoogleSignInRequest, request: Request, response: Response, google: GoogleServices
) -> GoogleAuthorizationResponse:
    """Keep a new sign-in with Google in its cookie, and return the page of Google."""
    if google is None:
        raise GoogleSignInUnavailableError
    start = begin_google_sign_in(
        persistent=body.remember,
        return_path=return_path_of(body.return_path),
        redirect_uri=str(request.url_for(CALLBACK_ROUTE)),
        services=google,
        email=body.email,
    )
    set_google_cookie(response, start.sealed)
    return GoogleAuthorizationResponse(authorize_url=start.authorization_url)


@router.get(
    "/callback",
    name=CALLBACK_ROUTE,
    summary="End a sign-in with Google",
    description=(
        "Where Google sends the browser back, with the state of the sign-in and a code, or an "
        "error such as `access_denied`. With the cookie of the start and its state, the API "
        "exchanges the code, checks the identity token of Google (its signature, issuer, "
        "audience, expiry and nonce), then opens a session on the account of the address that "
        "Google verified, in its first workspace, as `POST /auth/login` does. The refresh token "
        "goes in the `fanal_refresh` cookie, and the browser to the page asked for at the "
        "start, or the dashboard of the web app, which then renews the session with "
        "`POST /auth/refresh`. Otherwise, the browser goes to the sign-in page: "
        "`/connexion?echec=refus` when the user refused, `expire` without the cookie of the "
        "start, with another state or after ten minutes, `sans-espace` when the account belongs "
        "to no workspace, `indisponible` without the OAuth client of Google, `erreur` otherwise, "
        "the address of the shared demo account and another address than the `email` of the "
        "start included; `retour` keeps the page asked for. "
        "An address without an account opens no session: the API keeps it in the "
        "`fanal_google_sign_up` cookie (`HttpOnly`, `Secure`, `SameSite=Lax`, path "
        "`/auth/google/signup`, thirty minutes), with the name that Google gave, and sends the "
        "browser to `/inscription/google`, the step of the sign-up of the web app. "
        "After `POST /me/deletion/google`, the end opens no session and always leads to the "
        "profile: `/profil?suppression=confirme` with the `fanal_deletion_proof` cookie "
        "(`HttpOnly`, `Secure`, `SameSite=Lax`, path `/me/deletion`), whose proof serves once "
        "within five minutes, `autre-compte` when Google verified another address than the one "
        "of the account, or `refus`, `expire`, `indisponible` and `erreur` as above. "
        "The cookie of the start serves once."
    ),
    response_class=RedirectResponse,
    status_code=HTTPStatus.SEE_OTHER,
    responses={
        HTTPStatus.SEE_OTHER.value: {
            "description": (
                "To the web app, signed in, to its step of the sign-up, to its sign-in page, or to "
                "the profile of a user who is about to delete their account."
            )
        },
        **problem_responses(HTTPStatus.UNPROCESSABLE_CONTENT, HTTPStatus.SERVICE_UNAVAILABLE),
    },
)
async def end_google_sign_in(
    request: Request,
    services: Services,
    resources: Resources,
    google: GoogleServices,
    state: Annotated[str | None, Query(description="State of the sign-in.")] = None,
    code: Annotated[str | None, Query(description="Code that Google gave.")] = None,
    error: Annotated[
        str | None, Query(description="Error of Google, such as `access_denied`.")
    ] = None,
) -> RedirectResponse:
    """End a sign-in with Google, and send the browser to the web app."""
    web_app_url = resources.web_app_url
    if google is None:
        page = (
            deletion_page_of(web_app_url=web_app_url, value=UNAVAILABLE_VALUE)
            if is_deletion_state(state)
            else login_page_of(web_app_url=web_app_url, failure=UNAVAILABLE_VALUE, return_path=None)
        )
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
        clear_google_cookie(response)
        return response
    callback = GoogleCallback(
        sealed=request.cookies.get(GOOGLE_COOKIE_NAME),
        state=state,
        code=code,
        error=error,
        redirect_uri=str(request.url_for(CALLBACK_ROUTE)),
    )
    outcome = await finish_google_sign_in(callback=callback, google=google, auth=services)
    failure = outcome.failure or GoogleSignInFailure.FAILED
    if outcome.grant is not None:
        page = web_page_of(web_app_url=web_app_url, return_path=return_path_of(outcome.return_path))
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
        set_refresh_cookie(response, outcome.grant)
    elif outcome.sign_up is not None:
        page = web_page_of(web_app_url=web_app_url, return_path=SIGN_UP_PAGE)
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
        set_sign_up_cookie(response, outcome.sign_up)
    elif outcome.deletion_proof is not None:
        page = deletion_page_of(web_app_url=web_app_url, value=DELETION_PROVED_VALUE)
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
        set_deletion_cookie(response, outcome.deletion_proof)
    elif outcome.is_for_deletion:
        page = deletion_page_of(web_app_url=web_app_url, value=FAILURE_VALUES[failure])
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
    else:
        page = login_page_of(
            web_app_url=web_app_url,
            failure=FAILURE_VALUES[failure],
            return_path=outcome.return_path,
        )
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
    clear_google_cookie(response)
    return response


@router.get(
    "/signup",
    summary="Read the address of a sign-up with Google",
    description=(
        "What the step of the sign-up of the web app reads when it opens: the address that "
        "Google verified without an account, and the name that Google gave, or `null`, from "
        "the `fanal_google_sign_up` cookie that `GET /auth/google/callback` set. Needs no "
        "access token. Without the cookie, with a changed one or after thirty minutes, 401 "
        "`google-sign-up-expired`, which drops the cookie: the user signs in with Google again."
    ),
    response_description="The address and the name of the Google account.",
    responses=problem_responses(HTTPStatus.UNAUTHORIZED),
)
def get_google_sign_up(
    request: Request, seal: SignUpSeal, resources: Resources
) -> GoogleSignUpResponse:
    """Return the address and the name of the sign-up with Google on its way."""
    pending = read_google_sign_up(
        sealed=request.cookies.get(SIGN_UP_COOKIE_NAME), seal=seal, now=resources.clock.now()
    )
    return GoogleSignUpResponse(email=pending.email, name=pending.name)


@router.post(
    "/signup",
    status_code=HTTPStatus.CREATED,
    summary="Create an account with Google",
    description=(
        'Button "Créer mon compte" of the step of the sign-up: creates the user at the address '
        "that Google verified, without a password, their workspace, named after their brand, "
        "and makes them its admin, then opens a session that lasts as the user chose with "
        '"Rester connecté" before going to Google. The user takes the name that Google gave, '
        "or else `name`, then required (422 `blank_name`). `accept_terms` must be `true` (422 "
        "`terms_not_accepted`). "
        f"{SESSION_DESCRIPTION} "
        "The `fanal_google_sign_up` cookie goes with the sign-up. Without it, with a changed one "
        "or after thirty minutes, 401 `google-sign-up-expired`. When an account took the address "
        "meanwhile, 409 `email-taken`. Counts as a sign-up of the IP address, which may sign up "
        "5 times an hour (429)."
    ),
    response_description="The account is created and its session open.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_google_sign_up(
    body: GoogleSignUpRequest,
    request: Request,
    response: Response,
    services: Services,
    seal: SignUpSeal,
    client_ip: ClientIp,
) -> SessionResponse:
    """Create the account of the address that Google verified, and open its session."""
    command = GoogleSignUpCommand(
        sealed=request.cookies.get(SIGN_UP_COOKIE_NAME),
        name=body.name,
        workspace_name=body.workspace_name,
        client_ip=client_ip,
    )
    grant = await finish_google_sign_up(command=command, seal=seal, services=services)
    set_refresh_cookie(response, grant)
    clear_sign_up_cookie(response)
    return session_response(grant)
