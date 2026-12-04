"""Tests of the reading of the library of media, on in-memory doubles."""

import uuid
from datetime import timedelta

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.media.list_media import list_media
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.media.fakes import FakeMediaServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio


async def test_lists_the_media_of_the_workspace_the_last_first(
    fakes: FakeMediaServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    oven = fakes.media.add(workspace_id=workspace_id, name="Le four", created_at=START)
    lamp = fakes.media.add(
        workspace_id=workspace_id, name="Suspension Opaline", created_at=START + timedelta(days=1)
    )
    fakes.media.add(workspace_id=uuid.uuid4(), name="Autre marque", created_at=START)

    media = await list_media(caller=caller_of(camille), services=fakes.services)

    assert media == [lamp, oven]


async def test_lists_no_media_of_an_empty_library(
    fakes: FakeMediaServices, camille: FakeUser
) -> None:
    assert await list_media(caller=caller_of(camille), services=fakes.services) == []


async def test_lets_a_viewer_read_the_library(fakes: FakeMediaServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    lamp = fakes.media.add(workspace_id=workspace_id, created_at=START)
    viewer = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_id, role=Role.VIEWER
    )

    assert await list_media(caller=caller_of(viewer), services=fakes.services) == [lamp]


async def test_refuses_a_token_of_an_account_that_no_longer_exists(
    fakes: FakeMediaServices,
) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await list_media(caller=caller, services=fakes.services)


async def test_refuses_a_user_without_workspace(fakes: FakeMediaServices) -> None:
    alone = fakes.auth.accounts.add_user(email="seul@exemple.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await list_media(caller=caller_of(alone), services=fakes.services)
