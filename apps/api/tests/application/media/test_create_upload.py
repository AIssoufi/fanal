"""Tests of the writing of a media before its file is sent, on in-memory doubles."""

import re
import uuid

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.media.create_upload import create_upload, media_key
from fanal.application.media.errors import MediaRoleNotAllowedError, UploadRefusedError
from fanal.application.media.ports import NewUpload
from fanal.domain.media import MAX_SIZES, MediaKind, UploadIssue
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.media.fakes import (
    STORAGE_URL,
    UPLOAD_LIFETIME,
    FakeMediaServices,
    caller_of,
    workspace_of,
)

pytestmark = pytest.mark.anyio

PHOTO = NewUpload(file_name="Suspension Opaline.JPG", mime_type="image/jpeg", size=2_457_600)
"""Photo of a phone that a member uploads."""


async def test_writes_the_media_and_returns_where_to_send_its_file(
    fakes: FakeMediaServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)

    created = await create_upload(caller=caller_of(camille), upload=PHOTO, services=fakes.services)

    media = created.media
    assert fakes.media.of(workspace_id) == [media]
    assert (media.name, media.mime_type, media.size) == (
        "Suspension Opaline",
        "image/jpeg",
        2_457_600,
    )
    assert (media.alt_text, media.created_at, media.kind) == (None, START, MediaKind.IMAGE)
    assert re.fullmatch(rf"{workspace_id}/[0-9a-f-]{{36}}\.jpg", media.key)
    assert created.target.url == f"{STORAGE_URL}/{media.key}?size=2457600"
    assert created.target.method == "PUT"
    assert created.target.headers == {"Content-Type": "image/jpeg"}
    assert created.target.expires_at == START + UPLOAD_LIFETIME
    assert fakes.auth.unit_of_work.commits == 1


async def test_reads_the_type_whatever_its_case_and_blanks(
    fakes: FakeMediaServices, camille: FakeUser
) -> None:
    upload = NewUpload(file_name="Soufflage.mov", mime_type=" Video/QuickTime ", size=1)

    created = await create_upload(caller=caller_of(camille), upload=upload, services=fakes.services)

    assert created.media.mime_type == "video/quicktime"
    assert created.media.kind == MediaKind.VIDEO
    assert created.media.key.endswith(".mov")
    assert created.target.headers == {"Content-Type": "video/quicktime"}


async def test_gives_each_media_its_own_key(fakes: FakeMediaServices, camille: FakeUser) -> None:
    first = await create_upload(caller=caller_of(camille), upload=PHOTO, services=fakes.services)
    second = await create_upload(caller=caller_of(camille), upload=PHOTO, services=fakes.services)

    assert first.media.key != second.media.key
    assert first.media.id != second.media.id


@pytest.mark.parametrize(
    ("upload", "issue"),
    [
        (
            NewUpload(file_name="logo.svg", mime_type="image/svg+xml", size=10),
            UploadIssue.UNSUPPORTED_TYPE,
        ),
        (NewUpload(file_name="vide.png", mime_type="image/png", size=0), UploadIssue.EMPTY_FILE),
        (
            NewUpload(
                file_name="grande.png",
                mime_type="image/png",
                size=MAX_SIZES[MediaKind.IMAGE] + 1,
            ),
            UploadIssue.TOO_LARGE,
        ),
    ],
)
async def test_refuses_a_file_that_breaks_the_rules(
    fakes: FakeMediaServices, camille: FakeUser, upload: NewUpload, issue: UploadIssue
) -> None:
    with pytest.raises(UploadRefusedError) as refusal:
        await create_upload(caller=caller_of(camille), upload=upload, services=fakes.services)

    assert refusal.value.issue == issue
    assert fakes.media.media == []
    assert fakes.auth.unit_of_work.commits == 0


async def test_refuses_a_viewer(fakes: FakeMediaServices, camille: FakeUser) -> None:
    viewer = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    with pytest.raises(MediaRoleNotAllowedError):
        await create_upload(caller=caller_of(viewer), upload=PHOTO, services=fakes.services)

    assert fakes.media.media == []


async def test_lets_an_editor_upload(fakes: FakeMediaServices, camille: FakeUser) -> None:
    editor = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )

    created = await create_upload(caller=caller_of(editor), upload=PHOTO, services=fakes.services)

    assert fakes.media.of(workspace_of(camille)) == [created.media]


async def test_refuses_a_token_of_an_account_that_no_longer_exists(
    fakes: FakeMediaServices,
) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await create_upload(caller=caller, upload=PHOTO, services=fakes.services)


async def test_refuses_a_user_without_workspace(fakes: FakeMediaServices) -> None:
    alone = fakes.auth.accounts.add_user(email="seul@exemple.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await create_upload(caller=caller_of(alone), upload=PHOTO, services=fakes.services)


@pytest.mark.parametrize(
    ("mime_type", "extension"),
    [("image/png", ".png"), (" IMAGE/WEBP ", ".webp"), ("video/mp4", ".mp4"), ("text/plain", "")],
)
def test_keys_a_file_in_the_folder_of_its_workspace(mime_type: str, extension: str) -> None:
    workspace_id = uuid.uuid4()

    key = media_key(workspace_id=workspace_id, mime_type=mime_type)

    folder, name = key.split("/")
    assert folder == str(workspace_id)
    assert name.endswith(extension)
    assert uuid.UUID(name.removesuffix(extension))
