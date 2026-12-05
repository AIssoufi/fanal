"""Routes of the social accounts connected to the workspace of the signed-in user."""

import uuid
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Query, Request
from fastapi.responses import RedirectResponse

from fanal.api.accounts.dependencies import ConnectionServicesOf, Services
from fanal.api.accounts.redirects import CALLBACK_ROUTE, accounts_page_of
from fanal.api.accounts.schemas import (
    AccountListResponse,
    AccountResponse,
    AuthorizationResponse,
)
from fanal.api.auth.dependencies import Caller
from fanal.api.dependencies import Resources
from fanal.api.problems import problem_responses
from fanal.application.accounts.connections import (
    RedirectUri,
    finish_connection,
    start_connection,
    start_reconnection,
)
from fanal.application.accounts.list_accounts import list_accounts
from fanal.domain.social_accounts import Network

router = APIRouter(prefix="/accounts", tags=["accounts"])

CONNECTION_DESCRIPTION = (
    "Only the admins connect accounts: 403 `role-not-allowed` for an editor or a viewer. The "
    "connection lasts ten minutes, until the network sends the browser back to "
    "`GET /accounts/callback/{network}`. Needs the access token of a session in "
    "`Authorization: Bearer`: without a valid one, 401."
)
"""End of the description of the routes that start a connection."""


def callback_of(request: Request) -> RedirectUri:
    """Return the address of this API that each network sends the user back to."""

    def callback(network: Network) -> str:
        return str(request.url_for(CALLBACK_ROUTE, network=network.value))

    return callback


@router.get(
    "",
    summary="List the social accounts",
    description=(
        "Returns the social accounts connected to the workspace, whatever their status, such "
        "as the accounts that a post may go out on, each with the posts published on it since "
        "the start of the month, in the time zone of the profile, and its scheduled posts. Every "
        "member reads them, viewers included. "
        "Needs the access token of a session in `Authorization: Bearer`: without a valid one, "
        "401."
    ),
    response_description="The accounts, without their tokens.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_accounts(caller: Caller, services: Services) -> AccountListResponse:
    """Return the social accounts of the workspace of the caller."""
    listed = await list_accounts(caller=caller, services=services)
    return AccountListResponse(
        items=[
            AccountResponse(
                id=item.account.id,
                network=item.account.network,
                display_name=item.account.display_name,
                handle=item.account.handle,
                status=item.account.status,
                expires_at=item.account.expires_at,
                published_this_month=item.activity.published,
                scheduled=item.activity.scheduled,
            )
            for item in listed
        ]
    )


@router.post(
    "/connect/{network}",
    summary="Start connecting an account",
    description=(
        "Starts connecting a new account of a network to the workspace, with OAuth 2.0 and "
        "PKCE: returns the address of the authorization page of the network, where the admin "
        "lets Fanal publish. For now the Simulator plays every network and accepts at once. "
        f"{CONNECTION_DESCRIPTION}"
    ),
    response_description="The address of the authorization page of the network.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def connect_account(
    network: Network, caller: Caller, services: ConnectionServicesOf, request: Request
) -> AuthorizationResponse:
    """Start connecting an account of a network, and return the address of the network."""
    url = await start_connection(
        caller=caller, network=network, redirect_uri=callback_of(request), services=services
    )
    return AuthorizationResponse(authorize_url=url)


@router.post(
    "/{account_id}/reconnect",
    summary="Start reconnecting an account",
    description=(
        "Starts renewing the token of an account of the workspace, such as an expired one: "
        "returns the address of the authorization page of its network. The account keeps its "
        "id, its posts and its settings. 404 `account-not-found` when the workspace has no "
        f"account of this id. {CONNECTION_DESCRIPTION}"
    ),
    response_description="The address of the authorization page of the network.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def reconnect_account(
    account_id: uuid.UUID, caller: Caller, services: ConnectionServicesOf, request: Request
) -> AuthorizationResponse:
    """Start reconnecting an account, and return the address of its network."""
    url = await start_reconnection(
        caller=caller, account_id=account_id, redirect_uri=callback_of(request), services=services
    )
    return AuthorizationResponse(authorize_url=url)


@router.get(
    "/callback/{network}",
    name=CALLBACK_ROUTE,
    summary="End the connection of an account",
    description=(
        "Where the network sends the browser back, with the state of the connection and a "
        "code, or an error such as `access_denied`. The API exchanges the code with the PKCE "
        "verifier, keeps the token encrypted, then sends the browser to the accounts page of "
        "the web app: `/comptes?connecte=<id of the account>`, or `/comptes?echec=refus` when "
        "the admin refused, `expire` when the state is unknown, served already or ten minutes "
        "old, `erreur` otherwise. A state serves once. Needs no access token: the state stands "
        "for the admin who started the connection, who must still be one."
    ),
    response_class=RedirectResponse,
    status_code=HTTPStatus.SEE_OTHER,
    responses={
        HTTPStatus.SEE_OTHER.value: {"description": "To the accounts page of the web app."},
        **problem_responses(HTTPStatus.UNPROCESSABLE_CONTENT, HTTPStatus.SERVICE_UNAVAILABLE),
    },
)
async def finish_account_connection(
    network: Network,
    services: ConnectionServicesOf,
    resources: Resources,
    state: Annotated[str | None, Query(description="State of the connection.")] = None,
    code: Annotated[str | None, Query(description="Code that the network gave.")] = None,
    error: Annotated[
        str | None, Query(description="Error of the network, such as `access_denied`.")
    ] = None,
) -> RedirectResponse:
    """End a connection, and send the browser to the accounts page of the web app."""
    outcome = await finish_connection(
        network=network, state=state, code=code, error=error, services=services
    )
    page = accounts_page_of(web_app_url=resources.web_app_url, outcome=outcome)
    return RedirectResponse(page, status_code=HTTPStatus.SEE_OTHER)
