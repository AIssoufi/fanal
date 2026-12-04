"""Routes of the library of media of the workspace of the signed-in user."""

import uuid
from http import HTTPStatus

from fastapi import APIRouter

from fanal.api.auth.dependencies import Caller
from fanal.api.media.dependencies import Services
from fanal.api.media.schemas import (
    MediaListResponse,
    MediaResponse,
    MediaUpdateRequest,
    UploadTargetResponse,
    UploadUrlRequest,
    UploadUrlResponse,
)
from fanal.api.problems import problem_responses
from fanal.application.media.create_upload import create_upload
from fanal.application.media.list_media import list_media
from fanal.application.media.ports import MediaStorage, NewUpload, StoredMedia
from fanal.application.media.update_media import update_media

router = APIRouter(prefix="/media", tags=["media"])

SIGNED_IN_DESCRIPTION = (
    "Needs the access token of a session in `Authorization: Bearer`: without a valid one, 401. "
    "The media are those of the workspace of the user: a media of another workspace answers 404."
)
"""What every route of the media asks for, for their descriptions."""

WRITERS_DESCRIPTION = "Admins and editors only: a viewer gets 403."
"""Who may change the media, for the descriptions of the routes that do."""


def media_response(media: StoredMedia, storage: MediaStorage) -> MediaResponse:
    """Return a media as the routes answer it, with the address of its file."""
    return MediaResponse(
        id=media.id,
        name=media.name,
        kind=media.kind,
        mime_type=media.mime_type,
        size=media.size,
        alt_text=media.alt_text,
        url=storage.public_url(media.key),
        created_at=media.created_at,
    )


@router.post(
    "/upload-url",
    status_code=HTTPStatus.CREATED,
    summary="Ask for an upload address",
    description=(
        "Adds a media to the library of the workspace, named after its file, and returns the "
        "signed address where the browser sends the file, straight to the storage: a `PUT` "
        "with the headers given, before `expires_at`, 15 minutes later. The address is signed "
        "for the type and the size given: a file of another type or size is refused there. "
        "Only JPEG, PNG, WebP and GIF images up to 10 MiB, and MP4 and QuickTime videos up to "
        "200 MiB, are taken: any other file answers 422, on `mime_type` or `size`. "
        f"{WRITERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The new media, and where to send its file.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_upload_url(
    body: UploadUrlRequest, caller: Caller, services: Services
) -> UploadUrlResponse:
    """Write a media of the caller's workspace, and return where to send its file."""
    created = await create_upload(
        caller=caller,
        upload=NewUpload(file_name=body.file_name, mime_type=body.mime_type, size=body.size),
        services=services,
    )
    target = created.target
    return UploadUrlResponse(
        media=media_response(created.media, services.storage),
        upload=UploadTargetResponse(
            url=target.url,
            method=target.method,
            headers=target.headers,
            expires_at=target.expires_at,
        ),
    )


@router.get(
    "",
    summary="List the media",
    description=(
        "Returns the library of the workspace: its images and videos, the last uploaded "
        "first, with the address of each file. Every member reads them, viewers included. "
        f"{SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The media of the workspace.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_media(caller: Caller, services: Services) -> MediaListResponse:
    """Return the media of the workspace of the caller."""
    media = await list_media(caller=caller, services=services)
    return MediaListResponse(items=[media_response(item, services.storage) for item in media])


@router.patch(
    "/{media_id}",
    summary="Describe a media",
    description=(
        "Changes the description of a media for the people who cannot see it, which the "
        "networks that allow it give to the screen readers. The description loses its "
        "surrounding blanks; a blank one or null clears it. "
        f"{WRITERS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The media, changed.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def patch_media(
    media_id: uuid.UUID, body: MediaUpdateRequest, caller: Caller, services: Services
) -> MediaResponse:
    """Change the description of a media of the caller's workspace."""
    media = await update_media(
        caller=caller, media_id=media_id, alt_text=body.alt_text, services=services
    )
    return media_response(media, services.storage)
