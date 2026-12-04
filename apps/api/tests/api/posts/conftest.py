"""Doubles and clients shared by the tests of the routes of the posts."""

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from fanal.api.accounts.dependencies import get_account_services
from fanal.api.posts.dependencies import get_post_services
from fanal.domain.social_accounts import Network
from tests.api.posts.utils import PLANNED_AT, headers_of
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import (
    FakePost,
    FakePostServices,
    FakeSocialAccount,
    workspace_of,
)


@pytest.fixture
def post_fakes(fakes: FakeServices) -> FakePostServices:
    """Doubles of the posts, on the accounts of the doubles of the authentication."""
    return FakePostServices(auth=fakes)


@pytest.fixture
def client(auth_client: TestClient, post_fakes: FakePostServices) -> TestClient:
    """Client of an application whose use cases of the posts and of the social accounts run on
    the doubles."""
    app = auth_client.app
    assert isinstance(app, FastAPI)
    app.dependency_overrides[get_post_services] = lambda: post_fakes.services
    app.dependency_overrides[get_account_services] = lambda: post_fakes.account_services
    return auth_client


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.accounts.add_user(email="camille@maisonlumen.fr")


@pytest.fixture
def tiktok(post_fakes: FakePostServices, camille: FakeUser) -> FakeSocialAccount:
    """TikTok account of Maison Lumen."""
    return post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.TIKTOK)


@pytest.fixture
def draft(post_fakes: FakePostServices, camille: FakeUser, tiktok: FakeSocialAccount) -> FakePost:
    """Draft of Camille on TikTok, planned tomorrow, with a thread."""
    return post_fakes.posts.add_post(
        workspace_id=workspace_of(camille),
        author=camille,
        scheduled_at=PLANNED_AT,
        accounts=[tiktok],
        thread=["Étape 2"],
        updated_at=START,
    )


@pytest.fixture
def headers(fakes: FakeServices, camille: FakeUser) -> dict[str, str]:
    """Header of an access token of Camille."""
    return headers_of(fakes, camille)
