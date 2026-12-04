"""The members of the workspaces: who calls a use case, and the workspace they work in."""

import uuid
from typing import Protocol

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims, SessionIdentity, StoredUser


class MemberDirectory(Protocol):
    """Users and the workspace they work in."""

    async def find_identity(self, user_id: uuid.UUID) -> SessionIdentity | None:
        """Return the user with the first workspace they joined, or none without any."""
        ...

    async def find_user_by_id(self, user_id: uuid.UUID) -> StoredUser | None:
        """Return the user of an id, or none."""
        ...


async def find_member(*, caller: AccessClaims, members: MemberDirectory) -> SessionIdentity:
    """Return the caller with the workspace they work in, and their role there.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    identity = await members.find_identity(caller.user_id)
    if identity is not None:
        return identity
    if await members.find_user_by_id(caller.user_id) is None:
        raise InvalidAccessTokenError("The access token names no account.")
    raise NoWorkspaceError
