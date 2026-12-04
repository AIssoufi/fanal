"""Writing a media in the library of a workspace, before its file is sent."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.media.errors import MediaNotFoundError, UploadRefusedError
from fanal.application.media.members import find_media_writer
from fanal.application.media.ports import CreatedUpload, MediaServices, NewMedia, NewUpload
from fanal.domain.media import MEDIA_EXTENSIONS, media_name, upload_issue


def media_key(*, workspace_id: uuid.UUID, mime_type: str) -> str:
    """Return a new key for a file of a workspace: its folder, a random name and the extension of
    its type, such as `<workspace id>/<random id>.jpg`. Nobody guesses it."""
    extension = MEDIA_EXTENSIONS.get(mime_type.strip().lower(), "")
    return f"{workspace_id}/{uuid.uuid4()}{extension}"


async def create_upload(
    *, caller: AccessClaims, upload: NewUpload, services: MediaServices
) -> CreatedUpload:
    """Write a media of the caller's workspace, and return where their browser sends its file.

    The media joins the library at once, named after its file; the address of the sending
    lasts a short while.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        MediaRoleNotAllowedError: When the caller is a viewer.
        UploadRefusedError: When the type or the size of the file breaks the rules.
    """
    member = await find_media_writer(caller=caller, services=services)
    issue = upload_issue(mime_type=upload.mime_type, size=upload.size)
    if issue is not None:
        raise UploadRefusedError(issue)
    mime_type = upload.mime_type.strip().lower()
    key = media_key(workspace_id=member.workspace_id, mime_type=mime_type)
    now = services.clock.now()
    media_id = await services.media.create(
        workspace_id=member.workspace_id,
        media=NewMedia(
            name=media_name(upload.file_name), mime_type=mime_type, size=upload.size, key=key
        ),
        now=now,
    )
    await services.unit_of_work.commit()
    media = await services.media.find(workspace_id=member.workspace_id, media_id=media_id)
    if media is None:
        raise MediaNotFoundError
    target = services.storage.upload_target(key=key, mime_type=mime_type, size=upload.size, now=now)
    return CreatedUpload(media=media, target=target)
