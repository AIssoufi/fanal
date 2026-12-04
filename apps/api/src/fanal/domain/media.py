"""Media: the images and videos that a workspace uploads for its posts, and what it may upload."""

from enum import StrEnum
from pathlib import PurePosixPath


class MediaKind(StrEnum):
    """Kind of a media, which tells how the networks show it."""

    IMAGE = "image"
    VIDEO = "video"


MEDIA_TYPES: dict[str, MediaKind] = {
    "image/jpeg": MediaKind.IMAGE,
    "image/png": MediaKind.IMAGE,
    "image/webp": MediaKind.IMAGE,
    "image/gif": MediaKind.IMAGE,
    "video/mp4": MediaKind.VIDEO,
    "video/quicktime": MediaKind.VIDEO,
}
"""Types of the files that a workspace may upload, with their kind: the photos and videos that
the networks of Fanal all take."""

MEDIA_EXTENSIONS: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "video/mp4": ".mp4",
    "video/quicktime": ".mov",
}
"""Extension of the stored file of each type, whatever the name of the uploaded one."""

MEBIBYTE = 1024 * 1024
"""Bytes of a mebibyte."""

MAX_SIZES: dict[MediaKind, int] = {
    MediaKind.IMAGE: 10 * MEBIBYTE,
    MediaKind.VIDEO: 200 * MEBIBYTE,
}
"""Largest file of each kind, in bytes: a photo of a phone, and a short video."""

MEDIA_NAME_MAX_LENGTH = 255
"""Longest name of a media, as the library shows it."""

ALT_TEXT_MAX_LENGTH = 1000
"""Longest description of an image for the people who cannot see it, the limit of X."""

POST_MEDIA_MAX_COUNT = 4
"""Most media of a post: « Choisissez jusqu’à 4 médias » in the MediaPicker mockup, and the
most images that X takes."""


class UploadIssue(StrEnum):
    """Why a file may not be uploaded."""

    UNSUPPORTED_TYPE = "unsupported_type"
    """Its type is neither a photo nor a video that the networks take."""
    EMPTY_FILE = "empty_file"
    """It holds no byte."""
    TOO_LARGE = "too_large"
    """It is larger than its kind allows."""


def media_kind(mime_type: str) -> MediaKind | None:
    """Return the kind of a type of file, or none for a type that may not be uploaded."""
    return MEDIA_TYPES.get(mime_type.strip().lower())


def upload_issue(*, mime_type: str, size: int) -> UploadIssue | None:
    """Return why a file of this type and size may not be uploaded, or none when it may.

    Example:
        `upload_issue(mime_type="image/png", size=0)` gives `EMPTY_FILE`.
    """
    kind = media_kind(mime_type)
    if kind is None:
        return UploadIssue.UNSUPPORTED_TYPE
    if size <= 0:
        return UploadIssue.EMPTY_FILE
    if size > MAX_SIZES[kind]:
        return UploadIssue.TOO_LARGE
    return None


def media_name(file_name: str) -> str:
    """Return the name of a media from the name of its file: without its folders, its extension
    and its surrounding blanks, cut to the longest name. A name made of an extension alone keeps
    it.

    Example:
        `media_name("photos/Suspension Opaline.jpg")` gives `"Suspension Opaline"`.
    """
    base = PurePosixPath(file_name.replace("\\", "/")).name.strip()
    stem = PurePosixPath(base).stem.strip() or base
    return stem[:MEDIA_NAME_MAX_LENGTH]


def normalize_alt_text(alt_text: str | None) -> str | None:
    """Return a description of an image as stored: without its surrounding blanks, and none when
    nothing is left."""
    if alt_text is None:
        return None
    return alt_text.strip() or None
