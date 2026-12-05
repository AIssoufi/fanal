"""Listing the social accounts of the workspace of the signed-in user, with their activity."""

from dataclasses import replace

from fanal.application.accounts.ports import AccountActivity, AccountServices, ListedAccount
from fanal.application.auth.ports import AccessClaims
from fanal.application.members import find_member
from fanal.domain.social_accounts import current_status
from fanal.domain.users import start_of_month, zone_of


async def list_accounts(*, caller: AccessClaims, services: AccountServices) -> list[ListedAccount]:
    """Return the social accounts of the workspace of the caller, whatever their status, each
    with the posts published on it since the start of the month and its scheduled posts.

    An account whose token has ended is expired, whatever the status it was saved with.

    The month is the one of the time zone of the caller, Paris when their profile has none
    known. Every member reads them, viewers included, and never those of another workspace.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    member = await find_member(caller=caller, members=services.members)
    profile = await services.members.find_profile(member.user_id)
    zone = zone_of(None if profile is None else profile.time_zone)
    now = services.clock.now()
    month_start = start_of_month(now=now, zone=zone)
    workspace_id = member.workspace_id
    accounts = await services.accounts.list_for_workspace(workspace_id)
    activity = await services.accounts.count_activity(
        workspace_id=workspace_id, published_since=month_start
    )
    return [
        ListedAccount(
            account=replace(
                account,
                status=current_status(
                    status=account.status, expires_at=account.expires_at, now=now
                ),
            ),
            activity=activity.get(account.id, AccountActivity()),
        )
        for account in accounts
    ]
