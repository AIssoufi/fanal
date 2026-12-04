"""Describing a media of the library, for the people who cannot see it."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.media.errors import MediaNotFoundError
from fanal.application.media.members import find_media_writer
from fanal.application.media.ports import MediaServices, StoredMedia
from fanal.domain.media import normalize_alt_text


async def update_media(
    *, caller: AccessClaims, media_id: uuid.UUID, alt_text: str | None, services: MediaServices
) -> StoredMedia:
    """Change the description of a media of the caller's workspace, and return the media.

    The description loses its surrounding blanks; a blank one is cleared.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        MediaRoleNotAllowedError: When the caller is a viewer.
        MediaNotFoundError: When the workspace has no media of this id.
    """
    member = await find_media_writer(caller=caller, services=services)
    found = await services.media.find(workspace_id=member.workspace_id, media_id=media_id)
    if found is None:
        raise MediaNotFoundError
    await services.media.update_alt_text(
        workspace_id=member.workspace_id,
        media_id=media_id,
        alt_text=normalize_alt_text(alt_text),
    )
    await services.unit_of_work.commit()
    media = await services.media.find(workspace_id=member.workspace_id, media_id=media_id)
    if media is None:
        raise MediaNotFoundError
    return media
