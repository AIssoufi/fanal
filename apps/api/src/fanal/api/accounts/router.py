"""Routes of the social accounts connected to the workspace of the signed-in user."""

from http import HTTPStatus

from fastapi import APIRouter

from fanal.api.accounts.dependencies import Services
from fanal.api.accounts.schemas import AccountListResponse, AccountResponse
from fanal.api.auth.dependencies import Caller
from fanal.api.problems import problem_responses
from fanal.application.accounts.list_accounts import list_accounts

router = APIRouter(prefix="/accounts", tags=["accounts"])


@router.get(
    "",
    summary="List the social accounts",
    description=(
        "Returns the social accounts connected to the workspace, whatever their status, such "
        "as the accounts that a post may go out on. Every member reads them, viewers included. "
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
    accounts = await list_accounts(caller=caller, services=services)
    return AccountListResponse(
        items=[
            AccountResponse(
                id=account.id,
                network=account.network,
                display_name=account.display_name,
                handle=account.handle,
                status=account.status,
            )
            for account in accounts
        ]
    )
