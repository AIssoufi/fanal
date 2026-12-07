"""Routes of the sign-in with Google: the start, where "Continuer avec Google" leads the browser,
and the end, where Google sends it back. Both answer with a redirect, never with a body: the
browser goes through them, not a script of the web app."""

from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Query, Request
from fastapi.responses import RedirectResponse

from fanal.api.auth.cookies import set_refresh_cookie
from fanal.api.auth.dependencies import GoogleServices, Services
from fanal.api.auth.google_redirects import (
    CALLBACK_ROUTE,
    FAILURE_VALUES,
    GOOGLE_COOKIE_NAME,
    START_ROUTE,
    UNAVAILABLE_VALUE,
    clear_google_cookie,
    login_page_of,
    return_path_of,
    set_google_cookie,
    web_page_of,
)
from fanal.api.dependencies import Resources
from fanal.api.problems import problem_responses
from fanal.application.auth.google_sign_in import (
    GoogleCallback,
    GoogleSignInFailure,
    begin_google_sign_in,
    finish_google_sign_in,
)

router = APIRouter(prefix="/auth/google", tags=["auth"])


@router.get(
    "",
    name=START_ROUTE,
    summary="Sign in with Google",
    description=(
        'Where "Continuer avec Google" leads the browser, as a link rather than a request of a '
        "script. The API keeps the sign-in in the `fanal_google_sign_in` cookie (`HttpOnly`, "
        "`Secure`, `SameSite=Lax`, path `/auth/google`, ten minutes), then sends the browser to "
        "Google, where the user picks their account. Without the OAuth client of Google "
        "(`GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`), it sends the browser to the sign-in "
        "page of the web app instead: `/connexion?echec=indisponible`. Needs no access token."
    ),
    response_class=RedirectResponse,
    status_code=HTTPStatus.SEE_OTHER,
    responses={
        HTTPStatus.SEE_OTHER.value: {
            "description": (
                "To Google, or to the sign-in page of the web app when the sign-in with Google "
                "is off."
            )
        },
        **problem_responses(HTTPStatus.UNPROCESSABLE_CONTENT),
    },
)
async def start_google_sign_in(
    request: Request,
    resources: Resources,
    google: GoogleServices,
    remember: Annotated[
        bool,
        Query(
            description=(
                'Whether the user ticked "Rester connecté sur cet ordinateur": the session '
                "then lasts 30 days without activity, and the cookie outlives the browser."
            )
        ),
    ] = False,
    return_path: Annotated[
        str | None,
        Query(
            description=(
                "Page of the web app to open once signed in, such as `/calendrier?vue=semaine`: "
                "the dashboard when missing, or when it would lead out of the web app."
            ),
            examples=["/calendrier?vue=semaine"],
        ),
    ] = None,
) -> RedirectResponse:
    """Send the browser to Google, or back to the sign-in page when the sign-in is off."""
    path = return_path_of(return_path)
    if google is None:
        page = login_page_of(
            web_app_url=resources.web_app_url, failure=UNAVAILABLE_VALUE, return_path=path
        )
        return RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
    start = begin_google_sign_in(
        persistent=remember,
        return_path=path,
        redirect_uri=str(request.url_for(CALLBACK_ROUTE)),
        services=google,
    )
    response = RedirectResponse(start.authorization_url, status_code=HTTPStatus.SEE_OTHER)
    set_google_cookie(response, start.sealed)
    return response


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
        "start, with another state or after ten minutes, `compte-inconnu` when no account uses "
        "the address, `sans-espace` when the account belongs to no workspace, `indisponible` "
        "without the OAuth client of Google, `erreur` otherwise; `retour` keeps the page asked "
        "for. Google signs in only an account that exists, and never the shared demo account. "
        "The cookie of the start serves once."
    ),
    response_class=RedirectResponse,
    status_code=HTTPStatus.SEE_OTHER,
    responses={
        HTTPStatus.SEE_OTHER.value: {
            "description": "To the web app, signed in, or to its sign-in page."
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
        page = login_page_of(web_app_url=web_app_url, failure=UNAVAILABLE_VALUE, return_path=None)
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
    if outcome.grant is not None:
        page = web_page_of(web_app_url=web_app_url, return_path=return_path_of(outcome.return_path))
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
        set_refresh_cookie(response, outcome.grant)
    else:
        failure = outcome.failure or GoogleSignInFailure.FAILED
        page = login_page_of(
            web_app_url=web_app_url,
            failure=FAILURE_VALUES[failure],
            return_path=outcome.return_path,
        )
        response = RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
    clear_google_cookie(response)
    return response
