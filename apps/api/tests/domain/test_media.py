"""Tests of the rules of the media: the files that may be uploaded, and the names and descriptions
of the media."""

import pytest

from fanal.domain.media import (
    ALT_TEXT_MAX_LENGTH,
    MAX_SIZES,
    MEDIA_EXTENSIONS,
    MEDIA_NAME_MAX_LENGTH,
    MEDIA_TYPES,
    MediaKind,
    UploadIssue,
    media_kind,
    media_name,
    normalize_alt_text,
    upload_issue,
)

IMAGE_MAX = MAX_SIZES[MediaKind.IMAGE]
VIDEO_MAX = MAX_SIZES[MediaKind.VIDEO]


def test_gives_an_extension_to_each_type() -> None:
    assert set(MEDIA_EXTENSIONS) == set(MEDIA_TYPES)
    assert len(set(MEDIA_EXTENSIONS.values())) == len(MEDIA_EXTENSIONS)


def test_keeps_the_descriptions_to_the_limit_of_x() -> None:
    assert ALT_TEXT_MAX_LENGTH == 1000


@pytest.mark.parametrize(
    ("mime_type", "kind"),
    [
        ("image/jpeg", MediaKind.IMAGE),
        ("image/webp", MediaKind.IMAGE),
        ("video/quicktime", MediaKind.VIDEO),
        (" IMAGE/PNG ", MediaKind.IMAGE),
        ("image/svg+xml", None),
        ("application/pdf", None),
        ("image", None),
        ("", None),
    ],
)
def test_tells_the_kind_of_a_type(mime_type: str, kind: MediaKind | None) -> None:
    assert media_kind(mime_type) == kind


@pytest.mark.parametrize(
    ("mime_type", "size", "issue"),
    [
        ("image/jpeg", 1, None),
        ("image/png", IMAGE_MAX, None),
        ("image/png", IMAGE_MAX + 1, UploadIssue.TOO_LARGE),
        ("video/mp4", IMAGE_MAX + 1, None),
        ("video/mp4", VIDEO_MAX, None),
        ("video/mp4", VIDEO_MAX + 1, UploadIssue.TOO_LARGE),
        ("image/gif", 0, UploadIssue.EMPTY_FILE),
        ("image/gif", -1, UploadIssue.EMPTY_FILE),
        ("text/plain", 0, UploadIssue.UNSUPPORTED_TYPE),
        ("image/svg+xml", 1, UploadIssue.UNSUPPORTED_TYPE),
        ("", 1, UploadIssue.UNSUPPORTED_TYPE),
    ],
)
def test_tells_why_a_file_may_not_be_uploaded(
    mime_type: str, size: int, issue: UploadIssue | None
) -> None:
    assert upload_issue(mime_type=mime_type, size=size) == issue


@pytest.mark.parametrize(
    ("file_name", "name"),
    [
        ("Suspension Opaline.jpg", "Suspension Opaline"),
        ("photos/atelier/Le four.png", "Le four"),
        ("C:\\Users\\camille\\Teintes ambre.webp", "Teintes ambre"),
        ("  Verrier au travail .mov ", "Verrier au travail"),
        ("archive.final.mp4", "archive.final"),
        ("sans extension", "sans extension"),
        (".jpg", ".jpg"),
        ("photos/", "photos"),
        ("   ", ""),
        ("", ""),
    ],
)
def test_names_a_media_after_its_file(file_name: str, name: str) -> None:
    assert media_name(file_name) == name


def test_cuts_a_long_name() -> None:
    name = media_name("a" * (MEDIA_NAME_MAX_LENGTH + 10) + ".jpg")

    assert name == "a" * MEDIA_NAME_MAX_LENGTH


@pytest.mark.parametrize(
    ("alt_text", "stored"),
    [
        ("  Suspension ambrée allumée ", "Suspension ambrée allumée"),
        ("Le four", "Le four"),
        ("   ", None),
        ("", None),
        (None, None),
    ],
)
def test_normalizes_a_description(alt_text: str | None, stored: str | None) -> None:
    assert normalize_alt_text(alt_text) == stored
