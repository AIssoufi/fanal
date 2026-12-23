"""Changing the name of a social account in Fanal and its settings."""

import uuid
from dataclasses import dataclass, replace

from fanal.application.accounts.admins import find_account_admin
from fanal.application.accounts.errors import AccountNotFoundError
from fanal.application.accounts.list_accounts import list_accounts
from fanal.application.accounts.ports import AccountServices, ListedAccount
from fanal.application.auth.ports import AccessClaims
from fanal.domain.social_accounts import AccountSettings, normalize_signature, normalize_slots


@dataclass(frozen=True)
class AccountChanges:
    """New values of an account; a field left at `None` keeps its value."""

    display_name: str | None = None
    """Name of the account in Fanal, seen by the team only, without its surrounding blanks."""
    slots: tuple[str, ...] | None = None
    """Usual slots, `HH:MM`, which replace the old ones."""
    signature: str | None = None
    """Text added at the end of its posts; blank adds nothing."""
    requires_review: bool | None = None
    """Whether the posts of the editors on it go through a review."""


def changed_settings(*, settings: AccountSettings, changes: AccountChanges) -> AccountSettings:
    """Return settings with the values that changes set: the slots sorted each once, the
    signature without its surrounding blanks."""
    return replace(
        settings,
        slots=settings.slots if changes.slots is None else normalize_slots(changes.slots),
        signature=(
            settings.signature
            if changes.signature is None
            else normalize_signature(changes.signature)
        ),
        requires_review=(
            settings.requires_review if changes.requires_review is None else changes.requires_review
        ),
    )


async def update_account(
    *,
    caller: AccessClaims,
    account_id: uuid.UUID,
    changes: AccountChanges,
    services: AccountServices,
) -> ListedAccount:
    """Change the name in Fanal and the settings of an account of the workspace of the caller,
    and return it as the list shows it.

    The name on the network does not change: a reconnection keeps the name in Fanal.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        DemoAccountLockedError: When the caller is the shared demo account, whatever its role.
        AccountRoleNotAllowedError: When the caller is not an admin.
        AccountNotFoundError: When the workspace has no social account of this id, or it was
            disconnected.
    """
    admin = await find_account_admin(caller=caller, members=services.members)
    workspace_id = admin.workspace_id
    account = await services.accounts.find_account(workspace_id=workspace_id, account_id=account_id)
    if account is None:
        raise AccountNotFoundError
    new_name = None if changes.display_name is None else changes.display_name.strip()
    await services.accounts.save_settings(
        workspace_id=workspace_id,
        account_id=account_id,
        display_name=new_name or account.display_name,
        settings=changed_settings(settings=account.settings, changes=changes),
        now=services.clock.now(),
    )
    await services.unit_of_work.commit()
    listed = await list_accounts(caller=caller, services=services)
    updated = next((item for item in listed if item.account.id == account_id), None)
    if updated is None:
        raise AccountNotFoundError
    return updated
