"""Bodies of the routes of the media."""

import uuid
from datetime import datetime

from pydantic import BaseModel, Field

from fanal.domain.media import ALT_TEXT_MAX_LENGTH, MediaKind

FILE_NAME_MAX_LENGTH = 1024
"""Longest name of an uploaded file; the name of the media keeps its first 255 characters."""

MIME_TYPE_MAX_LENGTH = 127
"""Longest type of a file, as the database keeps it."""

EXAMPLE_MEDIA_ID = uuid.UUID("5b8e2c4a-7f1d-4e3b-9a6c-2d4f8e1b7c3a")

EXAMPLE_URL = (
    "https://api.fanal.issoufi.fr/media/files/0d6f6b8e-3c1a-4f2b-9e5d-7a8b9c0d1e2f/"
    "5b8e2c4a-7f1d-4e3b-9a6c-2d4f8e1b7c3a.jpg"
)

EXAMPLE_ALT_TEXT = "Suspension en verre soufflé ambré allumée au dessus d’une table en bois"


class UploadUrlRequest(BaseModel):
    """File that the browser of the user is about to send."""

    file_name: str = Field(
        min_length=1,
        max_length=FILE_NAME_MAX_LENGTH,
        description="Name of the file on the computer of the user: the media takes it, without "
        "its folders and its extension.",
        examples=["Suspension Opaline.jpg"],
    )
    mime_type: str = Field(
        min_length=1,
        max_length=MIME_TYPE_MAX_LENGTH,
        description="Type of the file: `image/jpeg`, `image/png`, `image/webp` or `image/gif` "
        "up to 10 MiB, `video/mp4` or `video/quicktime` up to 200 MiB.",
        examples=["image/jpeg"],
    )
    size: int = Field(ge=0, description="Size of the file, in bytes.", examples=[2_457_600])


class MediaResponse(BaseModel):
    """Image or video of the library of the workspace."""

    id: uuid.UUID = Field(examples=[EXAMPLE_MEDIA_ID])
    name: str = Field(
        description="Name that the library shows, from the name of the uploaded file.",
        examples=["Suspension Opaline"],
    )
    kind: MediaKind = Field(examples=[MediaKind.IMAGE])
    mime_type: str = Field(examples=["image/jpeg"])
    size: int = Field(description="Size of the file, in bytes.", examples=[2_457_600])
    alt_text: str | None = Field(
        description="Description of the image for the people who cannot see it; null until it "
        "is written.",
        examples=[EXAMPLE_ALT_TEXT],
    )
    url: str = Field(
        description="Address where the file is read, once the browser has sent it.",
        examples=[EXAMPLE_URL],
    )
    created_at: datetime = Field(description="When the upload was asked for, in UTC.")


class UploadTargetResponse(BaseModel):
    """Where and how the browser sends the file, straight to the storage."""

    url: str = Field(
        description="Signed address of the sending, valid until `expires_at`.",
        examples=[f"{EXAMPLE_URL}?expires=1764759600&signature=3f9a"],
    )
    method: str = Field(description="HTTP method of the sending.", examples=["PUT"])
    headers: dict[str, str] = Field(
        description="Headers that the sending must carry, as given: the signature covers them.",
        examples=[{"Content-Type": "image/jpeg"}],
    )
    expires_at: datetime = Field(description="End of the validity of the address, in UTC.")


class UploadUrlResponse(BaseModel):
    """Media written in the library, and where to send its file."""

    media: MediaResponse
    upload: UploadTargetResponse


class MediaListResponse(BaseModel):
    """Media of the library of the workspace, the last uploaded first."""

    items: list[MediaResponse]


class MediaUpdateRequest(BaseModel):
    """New description of a media."""

    alt_text: str | None = Field(
        max_length=ALT_TEXT_MAX_LENGTH,
        description="Description of the image for the people who cannot see it, read by the "
        "screen readers on the networks that allow it. Blank or null clears it.",
        examples=[EXAMPLE_ALT_TEXT],
    )
