"""Routes of the authentication: sign-up, sign-in, session of the demo, renewal and sign-out of a
session, and the reset of a forgotten password."""

from http import HTTPStatus

from fastapi import APIRouter, Response

from fanal.api.auth.cookies import clear_refresh_cookie, set_refresh_cookie
from fanal.api.auth.dependencies import ClientIp, RefreshCookie, Services
from fanal.api.auth.schemas import (
    LoginRequest,
    PasswordResetAccount,
    PasswordResetConfirmRequest,
    PasswordResetLink,
    PasswordResetRequest,
    SessionResponse,
    SessionUser,
    SessionWorkspace,
    SignUpRequest,
)
from fanal.api.problems import problem_responses
from fanal.application.auth.demo_session import DemoSessionCommand, open_demo_session
from fanal.application.auth.login import LoginCommand, log_in
from fanal.application.auth.logout import log_out
from fanal.application.auth.ports import SessionGrant
from fanal.application.auth.read_password_reset import read_password_reset
from fanal.application.auth.refresh_session import refresh_session
from fanal.application.auth.request_password_reset import (
    PasswordResetCommand,
    request_password_reset,
)
from fanal.application.auth.reset_password import PasswordResetConfirmation, reset_password
from fanal.application.auth.signup import SignUpCommand, sign_up
from fanal.domain.demo import is_demo_visitor

router = APIRouter(prefix="/auth", tags=["auth"])

SESSION_DESCRIPTION = (
    "The body holds the access token, valid for 15 minutes, and who the session belongs to. "
    "The refresh token goes in the `fanal_refresh` cookie (`HttpOnly`, `Secure`, "
    "`SameSite=Lax`, path `/auth`), which `POST /auth/refresh` reads."
)
"""What every route that opens a session answers, for their descriptions."""


def session_response(grant: SessionGrant) -> SessionResponse:
    """Return the body of a session that opened or was renewed."""
    identity = grant.identity
    return SessionResponse(
        access_token=grant.access_token,
        expires_in=int(grant.access_token_lifetime.total_seconds()),
        user=SessionUser(
            id=identity.user_id,
            email=identity.email,
            name=identity.name,
            is_demo=is_demo_visitor(identity.email),
            has_password=identity.has_password,
        ),
        workspace=SessionWorkspace(
            id=identity.workspace_id,
            name=identity.workspace_name,
            role=identity.role,
            requires_review=identity.requires_review,
        ),
    )


@router.post(
    "/signup",
    status_code=HTTPStatus.CREATED,
    summary="Create an account and its workspace",
    description=(
        "Creates the user, their workspace, named after their brand, and makes them its admin, "
        "then opens a session that ends with the browser. "
        f"{SESSION_DESCRIPTION} "
        "An IP address may sign up 5 times an hour."
    ),
    response_description="The account is created and its session open.",
    responses=problem_responses(
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_signup(
    body: SignUpRequest, response: Response, services: Services, client_ip: ClientIp
) -> SessionResponse:
    """Sign a new user up."""
    command = SignUpCommand(
        name=body.name,
        email=body.email,
        password=body.password,
        workspace_name=body.workspace_name,
        client_ip=client_ip,
    )
    grant = await sign_up(command=command, services=services)
    set_refresh_cookie(response, grant)
    return session_response(grant)


@router.post(
    "/login",
    summary="Sign in with an e-mail address and a password",
    description=(
        "Opens a session on the first workspace of the user. "
        f"{SESSION_DESCRIPTION} "
        "After 5 failures for an address, or 20 from an IP address, within 15 minutes, the "
        "next attempt waits: 429, with the seconds to wait in `Retry-After`."
    ),
    response_description="The session is open.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_login(
    body: LoginRequest, response: Response, services: Services, client_ip: ClientIp
) -> SessionResponse:
    """Sign a user in."""
    command = LoginCommand(
        email=body.email, password=body.password, persistent=body.remember, client_ip=client_ip
    )
    grant = await log_in(command=command, services=services)
    set_refresh_cookie(response, grant)
    return session_response(grant)


@router.post(
    "/demo",
    summary="Try the demo",
    description=(
        "Opens a session of the shared demo account, Visiteur Démo, an editor of the Maison "
        "Lumen workspace whose posts need no review, without a password. The session ends with "
        "the browser, and the reset of each night closes it. Every visitor shares the account: "
        "it keeps its address and its password, and changes neither the team nor the connected "
        "networks, whatever its role (403 `demo-account-locked`), and a "
        "replaced refresh token that comes back closes only its own session. "
        f"{SESSION_DESCRIPTION} "
        "An IP address may open 10 demo sessions an hour: then 429, with the seconds to wait in "
        "`Retry-After`. Without the demo data, 503 `demo-unavailable`."
    ),
    response_description="The demo session is open.",
    responses=problem_responses(HTTPStatus.TOO_MANY_REQUESTS, HTTPStatus.SERVICE_UNAVAILABLE),
)
async def post_demo(response: Response, services: Services, client_ip: ClientIp) -> SessionResponse:
    """Open a session of the shared demo account."""
    grant = await open_demo_session(
        command=DemoSessionCommand(client_ip=client_ip), services=services
    )
    set_refresh_cookie(response, grant)
    return session_response(grant)


@router.post(
    "/refresh",
    summary="Renew the session",
    description=(
        "Replaces the refresh token of the `fanal_refresh` cookie with a new one, and returns "
        "a new access token. A refresh token serves once: when a replaced one comes back, "
        "every session of the user closes. A closed session answers 401 and drops the cookie. "
        f"{SESSION_DESCRIPTION}"
    ),
    response_description="The session is renewed.",
    responses=problem_responses(HTTPStatus.UNAUTHORIZED, HTTPStatus.SERVICE_UNAVAILABLE),
)
async def post_refresh(
    response: Response, services: Services, refresh_token: RefreshCookie
) -> SessionResponse:
    """Renew the session of the refresh cookie."""
    grant = await refresh_session(refresh_token=refresh_token, services=services)
    set_refresh_cookie(response, grant)
    return session_response(grant)


@router.post(
    "/logout",
    status_code=HTTPStatus.NO_CONTENT,
    summary="Sign out",
    description=(
        "Closes the session of the `fanal_refresh` cookie and drops the cookie. Without a valid "
        "session, it answers the same. The access token held by the web app stays valid until "
        "it expires: forget it."
    ),
    response_description="The session is closed.",
    responses=problem_responses(HTTPStatus.SERVICE_UNAVAILABLE),
)
async def post_logout(response: Response, services: Services, refresh_token: RefreshCookie) -> None:
    """Close the session of the refresh cookie."""
    await log_out(refresh_token=refresh_token, services=services)
    clear_refresh_cookie(response)


@router.post(
    "/password-reset",
    status_code=HTTPStatus.ACCEPTED,
    response_class=Response,
    summary="Ask for a password reset link",
    description=(
        "Sends a link to choose a new password to the account of the address, if there is one, "
        "valid for an hour, in place of the previous links of the account. The answer is the "
        "same whether the account exists or not. The e-mail leaves through the queue of jobs. "
        "The shared demo account gets none: it keeps its password. "
        "An address may ask 3 times an hour, an IP address 10 times: then 429, with the "
        "seconds to wait in `Retry-After`."
    ),
    response_description="The request is taken.",
    responses=problem_responses(
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_password_reset(
    body: PasswordResetRequest, services: Services, client_ip: ClientIp
) -> None:
    """Send a password reset link, if the account exists."""
    command = PasswordResetCommand(email=body.email, client_ip=client_ip)
    await request_password_reset(command=command, services=services)


@router.post(
    "/password-reset/check",
    summary="Read a password reset link",
    description=(
        "Tells the address of the account of a valid link, without using it, so that the page "
        "of the link names the account. The token goes in the body, out of the logs of the "
        "addresses. A link that is unknown, already used, replaced by a newer one or expired "
        "answers 400."
    ),
    response_description="The link is valid.",
    responses=problem_responses(
        HTTPStatus.BAD_REQUEST,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_password_reset_check(
    body: PasswordResetLink, services: Services
) -> PasswordResetAccount:
    """Return the address of the account of a valid link."""
    return PasswordResetAccount(
        email=await read_password_reset(token=body.token, services=services)
    )


@router.post(
    "/password-reset/confirm",
    status_code=HTTPStatus.NO_CONTENT,
    summary="Choose a new password with a reset link",
    description=(
        "Replaces the password of the account of a valid link, then closes every session of "
        "the account: the user signs in again. The link and the other links of the account "
        "stop working. A link that is unknown, already used, replaced by a newer one or expired "
        "answers 400."
    ),
    response_description="The password is replaced.",
    responses=problem_responses(
        HTTPStatus.BAD_REQUEST,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_password_reset_confirm(
    body: PasswordResetConfirmRequest, services: Services
) -> None:
    """Replace the password of the account of a valid link."""
    command = PasswordResetConfirmation(token=body.token, password=body.password)
    await reset_password(command=command, services=services)
