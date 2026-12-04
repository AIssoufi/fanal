"""Tests of the routes of the media on in-memory doubles, with the files on the disk: the access
token, the bodies, the signed addresses and the isolation of the workspaces.

The tests of `tests/api/media/test_database.py` run them on Postgres.
"""

import uuid
from dataclasses import replace
from datetime import timedelta
from http import HTTPStatus
from pathlib import Path
from typing import Any

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.api.media.dependencies import Storage, get_media_services
from fanal.application.media.ports import MediaServices
from fanal.domain.media import ALT_TEXT_MAX_LENGTH, MAX_SIZES, MediaKind
from fanal.domain.workspaces import Role
from tests.api.posts.utils import headers_of
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.media.fakes import FakeMediaServices, workspace_of

PHOTO = b"\xff\xd8\xff\xe0 photo"
"""Bytes of the photo that the tests upload."""

PHOTO_UPLOAD = {
    "file_name": "Suspension Opaline.jpg",
    "mime_type": "image/jpeg",
    "size": len(PHOTO),
}
"""Body of `POST /media/upload-url` for the photo."""

ALT_TEXT = "Suspension en verre soufflé ambré allumée au dessus d’une table en bois"
"""Description of the photo of the MediaPicker mockup."""


@pytest.fixture
def media_fakes(fakes: FakeServices) -> FakeMediaServices:
    """Doubles of the media, on the accounts of the doubles of the authentication."""
    return FakeMediaServices(auth=fakes)


@pytest.fixture
def client(auth_client: TestClient, media_fakes: FakeMediaServices) -> TestClient:
    """Client of an application whose use cases of the media run on the doubles, with the
    storage of the disk."""
    app = auth_client.app
    assert isinstance(app, FastAPI)

    def services_on_the_disk(storage: Storage) -> MediaServices:
        return replace(media_fakes.services, storage=storage)

    app.dependency_overrides[get_media_services] = services_on_the_disk
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.accounts.add_user(email="camille@maisonlumen.fr")


def member_headers(
    fakes: FakeServices, media_fakes: FakeMediaServices, *, owner: FakeUser, role: Role
) -> dict[str, str]:
    """Return the header of an access token of a new member of the workspace of `owner`."""
    member = media_fakes.add_member(
        email=f"{role.value}@maisonlumen.fr", workspace_id=workspace_of(owner), role=role
    )
    return headers_of(fakes, member)


def ask_upload(client: TestClient, headers: dict[str, str], **changes: Any) -> Any:
    """Ask for the address of the photo, with changes to its body, and return the response."""
    return client.post("/media/upload-url", json={**PHOTO_UPLOAD, **changes}, headers=headers)


def send_file(
    client: TestClient, upload: dict[str, Any], content: bytes = PHOTO, **headers: str
) -> Any:
    """Send a file to the address of an upload, as the browser would, and return the response."""
    return client.request(
        upload["method"],
        upload["url"],
        content=content,
        headers={**upload["headers"], **headers},
    )


def test_writes_a_media_and_signs_where_to_send_its_file(
    client: TestClient, fakes: FakeServices, media_fakes: FakeMediaServices, camille: FakeUser
) -> None:
    response = ask_upload(client, headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.CREATED
    body = response.json()
    [stored] = media_fakes.media.of(workspace_of(camille))
    media_url = f"{BASE_URL}/media/files/{stored.key}"
    assert body["media"] == {
        "id": str(stored.id),
        "name": "Suspension Opaline",
        "kind": "image",
        "mime_type": "image/jpeg",
        "size": len(PHOTO),
        "alt_text": None,
        "url": media_url,
        "created_at": "2026-12-03T09:00:00Z",
    }
    assert body["upload"]["url"].startswith(f"{media_url}?expires=")
    assert "signature=" in body["upload"]["url"]
    assert body["upload"]["method"] == "PUT"
    assert body["upload"]["headers"] == {"Content-Type": "image/jpeg"}
    assert body["upload"]["expires_at"] == "2026-12-03T09:15:00Z"


def test_receives_the_file_then_serves_it(
    client: TestClient, fakes: FakeServices, camille: FakeUser, settings: Any
) -> None:
    body = ask_upload(client, headers_of(fakes, camille)).json()

    sent = send_file(client, body["upload"])
    read = client.get(body["media"]["url"])

    assert sent.status_code == HTTPStatus.NO_CONTENT
    assert read.status_code == HTTPStatus.OK
    assert read.content == PHOTO
    assert read.headers["content-type"] == "image/jpeg"
    folder: Path = settings.media_folder
    assert (folder / body["media"]["url"].split("/media/files/")[1]).read_bytes() == PHOTO


def test_refuses_a_file_sent_after_its_address_expires(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    body = ask_upload(client, headers_of(fakes, camille)).json()
    fakes.clock.advance(timedelta(minutes=15, seconds=1))

    sent = send_file(client, body["upload"])

    assert_problem(sent, status=HTTPStatus.FORBIDDEN, code="invalid-upload-url")
    assert client.get(body["media"]["url"]).status_code == HTTPStatus.NOT_FOUND


@pytest.mark.parametrize(
    ("content", "headers"),
    [
        (PHOTO, {"Content-Type": "image/png"}),
        (PHOTO + b"!", {}),
        (PHOTO[:-1], {}),
    ],
)
def test_refuses_a_file_of_another_type_or_size_than_signed(
    client: TestClient,
    fakes: FakeServices,
    camille: FakeUser,
    content: bytes,
    headers: dict[str, str],
) -> None:
    body = ask_upload(client, headers_of(fakes, camille)).json()

    sent = send_file(client, body["upload"], content, **headers)

    assert_problem(sent, status=HTTPStatus.FORBIDDEN, code="invalid-upload-url")
    assert client.get(body["media"]["url"]).status_code == HTTPStatus.NOT_FOUND


def test_refuses_a_file_shorter_than_its_length(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    body = ask_upload(client, headers_of(fakes, camille)).json()

    sent = send_file(client, body["upload"], PHOTO[:-1], **{"Content-Length": str(len(PHOTO))})

    assert_problem(sent, status=HTTPStatus.BAD_REQUEST, code="upload-size-mismatch")
    assert client.get(body["media"]["url"]).status_code == HTTPStatus.NOT_FOUND


@pytest.mark.parametrize(
    "query", ["", "?expires=1764752400", "?signature=abc", "?expires=1764752400&signature=abc"]
)
def test_refuses_a_file_sent_without_a_valid_signature(client: TestClient, query: str) -> None:
    key = f"{uuid.uuid4()}/{uuid.uuid4()}.jpg"

    sent = client.put(
        f"/media/files/{key}{query}", content=PHOTO, headers={"Content-Type": "image/jpeg"}
    )

    assert_problem(sent, status=HTTPStatus.FORBIDDEN, code="invalid-upload-url")


@pytest.mark.parametrize(
    "key",
    [
        f"{uuid.uuid4()}/{uuid.uuid4()}.jpg",
        f"{uuid.uuid4()}/{uuid.uuid4()}.exe",
        "..%2F..%2Fpyproject.toml",
        "pyproject.toml",
    ],
)
def test_serves_no_file_for_an_unknown_key(client: TestClient, key: str) -> None:
    response = client.get(f"/media/files/{key}")

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="media-file-not-found")


@pytest.mark.parametrize(
    ("changes", "field", "code"),
    [
        ({"mime_type": "image/svg+xml"}, "mime_type", "unsupported_type"),
        ({"size": 0}, "size", "empty_file"),
        ({"size": MAX_SIZES[MediaKind.IMAGE] + 1}, "size", "too_large"),
        ({"size": -1}, "size", "greater_than_equal"),
        ({"size": "beaucoup"}, "size", "int_parsing"),
        ({"file_name": ""}, "file_name", "string_too_short"),
        ({"mime_type": None}, "mime_type", "string_type"),
    ],
)
def test_refuses_a_file_that_breaks_the_rules(
    client: TestClient,
    fakes: FakeServices,
    media_fakes: FakeMediaServices,
    camille: FakeUser,
    changes: dict[str, Any],
    field: str,
    code: str,
) -> None:
    response = ask_upload(client, headers_of(fakes, camille), **changes)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(issue["field"], issue["code"]) for issue in response.json()["errors"]] == [
        (field, code)
    ]
    assert media_fakes.media.media == []


def test_refuses_an_upload_without_its_values(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    response = client.post("/media/upload-url", json={}, headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert sorted(issue["field"] for issue in response.json()["errors"]) == [
        "file_name",
        "mime_type",
        "size",
    ]


def test_lets_a_viewer_read_but_not_upload_nor_describe(
    client: TestClient, fakes: FakeServices, media_fakes: FakeMediaServices, camille: FakeUser
) -> None:
    lamp = media_fakes.media.add(workspace_id=workspace_of(camille), created_at=START)
    viewer = member_headers(fakes, media_fakes, owner=camille, role=Role.VIEWER)

    listed = client.get("/media", headers=viewer)
    uploaded = ask_upload(client, viewer)
    described = client.patch(f"/media/{lamp.id}", json={"alt_text": ALT_TEXT}, headers=viewer)

    assert [item["id"] for item in listed.json()["items"]] == [str(lamp.id)]
    assert_problem(uploaded, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert_problem(described, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert len(media_fakes.media.media) == 1


def test_lets_an_editor_upload(
    client: TestClient, fakes: FakeServices, media_fakes: FakeMediaServices, camille: FakeUser
) -> None:
    editor = member_headers(fakes, media_fakes, owner=camille, role=Role.EDITOR)

    assert ask_upload(client, editor).status_code == HTTPStatus.CREATED


@pytest.mark.parametrize(
    ("method", "route"),
    [("POST", "/media/upload-url"), ("GET", "/media"), ("PATCH", f"/media/{uuid.uuid4()}")],
)
def test_needs_an_access_token(client: TestClient, method: str, route: str) -> None:
    response = client.request(method, route, json={})

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_lists_the_library_the_last_uploaded_first(
    client: TestClient, fakes: FakeServices, media_fakes: FakeMediaServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    oven = media_fakes.media.add(workspace_id=workspace_id, name="Le four", created_at=START)
    video = media_fakes.media.add(
        workspace_id=workspace_id,
        name="Soufflage en accéléré",
        mime_type="video/mp4",
        created_at=START + timedelta(days=1),
    )
    media_fakes.media.add(workspace_id=uuid.uuid4(), name="Autre marque", created_at=START)

    response = client.get("/media", headers=headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.OK
    items = response.json()["items"]
    assert [(item["name"], item["kind"]) for item in items] == [
        ("Soufflage en accéléré", "video"),
        ("Le four", "image"),
    ]
    assert items[0]["url"] == f"{BASE_URL}/media/files/{video.key}"
    assert items[1]["id"] == str(oven.id)


def test_lists_an_empty_library(client: TestClient, fakes: FakeServices, camille: FakeUser) -> None:
    response = client.get("/media", headers=headers_of(fakes, camille))

    assert response.json() == {"items": []}


def test_describes_a_media(
    client: TestClient, fakes: FakeServices, media_fakes: FakeMediaServices, camille: FakeUser
) -> None:
    lamp = media_fakes.media.add(workspace_id=workspace_of(camille), created_at=START)

    described = client.patch(
        f"/media/{lamp.id}", json={"alt_text": f" {ALT_TEXT} "}, headers=headers_of(fakes, camille)
    )
    cleared = client.patch(
        f"/media/{lamp.id}", json={"alt_text": None}, headers=headers_of(fakes, camille)
    )

    assert described.status_code == HTTPStatus.OK
    assert described.json()["alt_text"] == ALT_TEXT
    assert described.json()["url"] == f"{BASE_URL}/media/files/{lamp.key}"
    assert cleared.json()["alt_text"] is None


@pytest.mark.parametrize(
    ("body", "code"),
    [
        ({"alt_text": "a" * (ALT_TEXT_MAX_LENGTH + 1)}, "string_too_long"),
        ({}, "missing"),
        ({"alt_text": 12}, "string_type"),
    ],
)
def test_refuses_a_description_that_breaks_the_rules(
    client: TestClient,
    fakes: FakeServices,
    media_fakes: FakeMediaServices,
    camille: FakeUser,
    body: dict[str, Any],
    code: str,
) -> None:
    lamp = media_fakes.media.add(workspace_id=workspace_of(camille), created_at=START)

    response = client.patch(f"/media/{lamp.id}", json=body, headers=headers_of(fakes, camille))

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(issue["field"], issue["code"]) for issue in response.json()["errors"]] == [
        ("alt_text", code)
    ]


def test_takes_a_description_at_its_limit(
    client: TestClient, fakes: FakeServices, media_fakes: FakeMediaServices, camille: FakeUser
) -> None:
    lamp = media_fakes.media.add(workspace_id=workspace_of(camille), created_at=START)
    alt_text = "a" * ALT_TEXT_MAX_LENGTH

    response = client.patch(
        f"/media/{lamp.id}", json={"alt_text": alt_text}, headers=headers_of(fakes, camille)
    )

    assert response.json()["alt_text"] == alt_text


@pytest.mark.parametrize("owner", ["another workspace", "nobody"])
def test_hides_a_media_of_another_workspace(
    client: TestClient,
    fakes: FakeServices,
    media_fakes: FakeMediaServices,
    camille: FakeUser,
    owner: str,
) -> None:
    media_id = (
        media_fakes.media.add(workspace_id=uuid.uuid4(), created_at=START).id
        if owner == "another workspace"
        else uuid.uuid4()
    )

    response = client.patch(
        f"/media/{media_id}", json={"alt_text": ALT_TEXT}, headers=headers_of(fakes, camille)
    )

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="media-not-found")


def test_refuses_a_media_id_that_is_not_a_uuid(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    response = client.patch(
        "/media/suspension", json={"alt_text": ALT_TEXT}, headers=headers_of(fakes, camille)
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
