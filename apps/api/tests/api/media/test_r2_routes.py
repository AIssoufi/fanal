"""Tests of the routes of the media once the settings of R2 are set, as in production: the
addresses lead to the bucket and to its public address, rather than to the API."""

from dataclasses import replace
from http import HTTPStatus
from urllib.parse import parse_qs, urlsplit

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import SecretStr

from fanal.api.media.dependencies import Storage, get_media_services
from fanal.application.media.ports import MediaServices
from fanal.settings import Settings
from tests.api.posts.utils import headers_of
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.media.fakes import FakeMediaServices, workspace_of

PUBLIC_URL = "https://media.fanal.issoufi.fr"
"""Public address of the bucket."""

PHOTO_UPLOAD = {"file_name": "Suspension Opaline.jpg", "mime_type": "image/jpeg", "size": 2_457_600}
"""Body of `POST /media/upload-url` for a photo of 2.4 MiB."""


@pytest.fixture
def settings(settings: Settings) -> Settings:
    """Settings of a test, with R2 as in production, on a made-up account."""
    settings.r2_endpoint = "https://account.r2.cloudflarestorage.com"
    settings.r2_bucket = "fanal-media"
    settings.r2_access_key_id = "test-key-id"
    settings.r2_secret_access_key = SecretStr("test-secret-key")
    settings.r2_public_url = PUBLIC_URL
    return settings


@pytest.fixture
def media_fakes(fakes: FakeServices) -> FakeMediaServices:
    """Doubles of the media, on the accounts of the doubles of the authentication."""
    return FakeMediaServices(auth=fakes)


@pytest.fixture
def client(auth_client: TestClient, media_fakes: FakeMediaServices) -> TestClient:
    """Client of an application whose use cases of the media run on doubles, with the storage
    that the settings choose."""
    app = auth_client.app
    assert isinstance(app, FastAPI)

    def services_on_the_storage(storage: Storage) -> MediaServices:
        return replace(media_fakes.services, storage=storage)

    app.dependency_overrides[get_media_services] = services_on_the_storage
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.accounts.add_user(email="camille@maisonlumen.fr")


def test_signs_an_address_of_r2_and_reads_the_file_on_the_bucket(
    client: TestClient, fakes: FakeServices, media_fakes: FakeMediaServices, camille: FakeUser
) -> None:
    response = client.post(
        "/media/upload-url", json=PHOTO_UPLOAD, headers=headers_of(fakes, camille)
    )

    assert response.status_code == HTTPStatus.CREATED
    body = response.json()
    [stored] = media_fakes.media.of(workspace_of(camille))
    assert body["media"]["url"] == f"{PUBLIC_URL}/{stored.key}"
    upload = urlsplit(body["upload"]["url"])
    assert upload.netloc == "account.r2.cloudflarestorage.com"
    assert upload.path == f"/fanal-media/{stored.key}"
    assert parse_qs(upload.query)["X-Amz-SignedHeaders"] == ["content-length;content-type;host"]
    assert "test-secret-key" not in body["upload"]["url"]
    assert body["upload"]["method"] == "PUT"
    assert body["upload"]["headers"] == {"Content-Type": "image/jpeg"}
    assert body["upload"]["expires_at"] == "2026-12-03T09:15:00Z"


def test_lists_the_library_on_the_public_address_of_the_bucket(
    client: TestClient, fakes: FakeServices, camille: FakeUser
) -> None:
    client.post("/media/upload-url", json=PHOTO_UPLOAD, headers=headers_of(fakes, camille))

    response = client.get("/media", headers=headers_of(fakes, camille))

    assert response.status_code == HTTPStatus.OK
    [media] = response.json()["items"]
    assert media["url"].startswith(f"{PUBLIC_URL}/")
