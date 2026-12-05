"""The social accounts that a post goes out on, and the media that it shows, checked against
the workspace."""

import uuid
from collections.abc import Iterable

from fanal.application.posts.errors import UnknownAccountsError, UnknownMediaError
from fanal.application.posts.ports import PostServices


def unique_ids(account_ids: Iterable[uuid.UUID]) -> tuple[uuid.UUID, ...]:
    """Return the ids once each, in the order of their first occurrence."""
    return tuple(dict.fromkeys(account_ids))


async def check_accounts(
    *, workspace_id: uuid.UUID, account_ids: tuple[uuid.UUID, ...], services: PostServices
) -> None:
    """Check that every account is a social account of the workspace.

    Raises:
        UnknownAccountsError: With the ids of the accounts that the workspace does not have,
            whether they never existed, belong to another workspace or were disconnected.
    """
    if not account_ids:
        return
    known = await services.posts.find_account_ids(
        workspace_id=workspace_id, account_ids=account_ids
    )
    unknown = [account_id for account_id in account_ids if account_id not in known]
    if unknown:
        raise UnknownAccountsError(unknown)


async def check_media(
    *, workspace_id: uuid.UUID, media_ids: tuple[uuid.UUID, ...], services: PostServices
) -> None:
    """Check that every media is a media of the library of the workspace.

    Raises:
        UnknownMediaError: With the ids of the media that the workspace does not have, whether
            they never existed or belong to another workspace.
    """
    if not media_ids:
        return
    known = await services.posts.find_media_ids(workspace_id=workspace_id, media_ids=media_ids)
    unknown = [media_id for media_id in media_ids if media_id not in known]
    if unknown:
        raise UnknownMediaError(unknown)
