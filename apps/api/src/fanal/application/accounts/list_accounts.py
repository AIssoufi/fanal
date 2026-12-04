"""Listing the social accounts of the workspace of the signed-in user."""

from fanal.application.accounts.ports import AccountServices, StoredSocialAccount
from fanal.application.auth.ports import AccessClaims
from fanal.application.members import find_member


async def list_accounts(
    *, caller: AccessClaims, services: AccountServices
) -> list[StoredSocialAccount]:
    """Return the social accounts of the workspace of the caller, whatever their status.

    Every member reads them, viewers included, and never those of another workspace.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    member = await find_member(caller=caller, members=services.members)
    return await services.accounts.list_for_workspace(member.workspace_id)
