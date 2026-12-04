"""Tests of the routes of the media on Postgres, with the files on the disk: a whole upload,
its description, and the isolation of the workspaces, which no media crosses."""

from collections.abc import Iterator
from dataclasses import replace
from http import HTTPStatus
from typing import Any

import pytest
from alembic import command
from argon2.profiles import CHEAPEST
from fastapi.testclient import TestClient
from sqlalchemy import Engine, create_engine, select, text
from sqlalchemy.orm import Session

from fanal.adapters.database.models import Media
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.main import create_app
from fanal.settings import Settings
from tests.adapters.database.utils import DatabaseFactory, alembic_config
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import PASSWORD, FixedClock

pytestmark = pytest.mark.database

TABLES = "users, workspaces, auth_attempts"
"""Tables that the tests empty, the others with them (`CASCADE`)."""

PHOTO = b"\x89PNG photo"
"""Bytes of the photo that the tests upload."""


@pytest.fixture(scope="module")
def media_engine(make_database: DatabaseFactory) -> Iterator[Engine]:
    """Engine on a migrated test database, which the application of each test uses too."""
    url = make_database("media")
    command.upgrade(alembic_config(url), "head")
    engine = create_engine(url)
    yield engine
    engine.dispose()


@pytest.fixture
def client(settings: Settings, media_engine: Engine) -> Iterator[TestClient]:
    """Client of an application on the test database, emptied after the test."""
    settings.database_url = media_engine.url.render_as_string(hide_password=False)
    app = create_app(settings)
    app.state.resources = replace(
        app.state.resources, passwords=Argon2PasswordHasher(CHEAPEST), clock=FixedClock()
    )
    try:
        with TestClient(app, base_url=BASE_URL) as test_client:
            yield test_client
    finally:
        with media_engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} CASCADE"))


def sign_up(client: TestClient, *, email: str, workspace: str) -> dict[str, str]:
    """Sign up the admin of a new workspace, and return the header of their access token."""
    response = client.post(
        "/auth/signup",
        json={
            "name": "Camille Roux",
            "email": email,
            "password": PASSWORD,
            "workspace_name": workspace,
        },
    )
    assert response.status_code == HTTPStatus.CREATED
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def upload_photo(client: TestClient, headers: dict[str, str]) -> Any:
    """Upload the photo through the API and its signed address, and return its media."""
    created = client.post(
        "/media/upload-url",
        json={"file_name": "atelier/Le four.png", "mime_type": "image/png", "size": len(PHOTO)},
        headers=headers,
    )
    assert created.status_code == HTTPStatus.CREATED
    upload = created.json()["upload"]
    sent = client.request(upload["method"], upload["url"], content=PHOTO, headers=upload["headers"])
    assert sent.status_code == HTTPStatus.NO_CONTENT
    return created.json()["media"]


def test_uploads_lists_and_describes_a_media(media_engine: Engine, client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")

    media = upload_photo(client, camille)
    read = client.get(media["url"])
    listed = client.get("/media", headers=camille)
    described = client.patch(
        f"/media/{media['id']}", json={"alt_text": "Le four de l’atelier"}, headers=camille
    )

    assert (media["name"], media["kind"], media["size"]) == ("Le four", "image", len(PHOTO))
    assert (read.content, read.headers["content-type"]) == (PHOTO, "image/png")
    assert listed.json()["items"] == [media]
    assert described.json() == {**media, "alt_text": "Le four de l’atelier"}
    with Session(media_engine) as session:
        row = session.scalars(select(Media)).one()
    assert media["url"] == f"{BASE_URL}/media/files/{row.r2_key}"
    assert row.alt_text == "Le four de l’atelier"


def test_keeps_each_workspace_to_itself(client: TestClient) -> None:
    camille = sign_up(client, email="camille@maisonlumen.fr", workspace="Maison Lumen")
    other = sign_up(client, email="lea@verrerie-garnier.fr", workspace="Verrerie Garnier")
    media = upload_photo(client, camille)

    listed = client.get("/media", headers=other)
    described = client.patch(f"/media/{media['id']}", json={"alt_text": "Volé"}, headers=other)

    assert listed.json() == {"items": []}
    assert_problem(described, status=HTTPStatus.NOT_FOUND, code="media-not-found")
    assert client.get("/media", headers=camille).json()["items"] == [media]
