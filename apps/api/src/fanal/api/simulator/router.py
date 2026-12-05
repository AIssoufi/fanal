"""Authorization page of the Simulator, which plays the networks during a connection: hidden from
the OpenAPI document, since the web app never calls it, the browser only goes through it."""

from http import HTTPStatus
from typing import Annotated
from urllib.parse import urlencode

from fastapi import APIRouter, Query, Request
from fastapi.responses import RedirectResponse

from fanal.adapters.oauth.simulator import CLIENT_ID, authorization_error
from fanal.api.accounts.dependencies import Provider
from fanal.api.accounts.redirects import CALLBACK_ROUTE
from fanal.api.problems import ProblemError
from fanal.domain.social_accounts import Network

router = APIRouter(prefix="/simulator", include_in_schema=False)

OptionalText = Annotated[str, Query()]
"""Parameter of the authorization request, empty when missing."""


@router.get("/{network}/authorize")
async def authorize(
    network: Network,
    request: Request,
    provider: Provider,
    response_type: OptionalText = "",
    client_id: OptionalText = "",
    redirect_uri: OptionalText = "",
    state: OptionalText = "",
    code_challenge: OptionalText = "",
    code_challenge_method: OptionalText = "",
    login_hint: OptionalText = "",
) -> RedirectResponse:
    """Accept an authorization request at once, as a user who lets Fanal publish would, and send
    the browser back with a code; or with an error when the request lacks a state or a S256
    challenge.

    The Simulator sends back only to the callback of this API for the network: any other client
    or address gets a 400 and no redirect, so that the page never sends a code elsewhere.

    Raises:
        ProblemError: 400 for another client or address.
    """
    callback = str(request.url_for(CALLBACK_ROUTE, network=network.value))
    is_known_client = client_id == CLIENT_ID and redirect_uri == callback
    if not is_known_client:
        raise ProblemError(
            status=HTTPStatus.BAD_REQUEST,
            code="invalid-authorization-request",
            title="Invalid authorization request",
            detail="The Simulator sends codes only to Fanal, at the callback of the network.",
        )
    error = authorization_error(
        response_type=response_type,
        state=state,
        code_challenge=code_challenge,
        code_challenge_method=code_challenge_method,
    )
    if error is not None:
        query = {"error": error, "state": state}
    else:
        code = provider.issue_code(
            network=network,
            redirect_uri=redirect_uri,
            code_challenge=code_challenge,
            login_hint=login_hint,
        )
        query = {"code": code, "state": state}
    return RedirectResponse(f"{callback}?{urlencode(query)}", status_code=HTTPStatus.SEE_OTHER)
