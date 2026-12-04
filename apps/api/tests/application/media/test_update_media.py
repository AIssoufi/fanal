"""Tests of the description of a media, on in-memory doubles."""

import uuid

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError
from fanal.application.auth.ports import AccessClaims
from fanal.application.media.errors import MediaNotFoundError, MediaRoleNotAllowedError
from fanal.application.media.update_media import update_media
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.media.fakes import FakeMediaServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

ALT_TEXT = "Suspension en verre soufflé ambré allumée au dessus d’une table en bois"
"""Description of the photo of the MediaPicker mockup."""


async def test_describes_a_media(fakes: FakeMediaServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    lamp = fakes.media.add(workspace_id=workspace_id, created_at=START)

    media = await update_media(
        caller=caller_of(camille),
        media_id=lamp.id,
        alt_text=f"  {ALT_TEXT} ",
        services=fakes.services,
    )

    assert media.alt_text == ALT_TEXT
    assert fakes.media.of(workspace_id)[0].alt_text == ALT_TEXT
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize("alt_text", ["   ", "", None])
async def test_clears_a_blank_description(
    fakes: FakeMediaServices, camille: FakeUser, alt_text: str | None
) -> None:
    lamp = fakes.media.add(workspace_id=workspace_of(camille), created_at=START)
    await update_media(
        caller=caller_of(camille), media_id=lamp.id, alt_text=ALT_TEXT, services=fakes.services
    )

    media = await update_media(
        caller=caller_of(camille), media_id=lamp.id, alt_text=alt_text, services=fakes.services
    )

    assert media.alt_text is None


async def test_hides_the_media_of_another_workspace(
    fakes: FakeMediaServices, camille: FakeUser
) -> None:
    other = fakes.media.add(workspace_id=uuid.uuid4(), created_at=START)

    with pytest.raises(MediaNotFoundError):
        await update_media(
            caller=caller_of(camille), media_id=other.id, alt_text=ALT_TEXT, services=fakes.services
        )

    assert fakes.media.media[0][1].alt_text is None
    assert fakes.auth.unit_of_work.commits == 0


async def test_refuses_an_unknown_media(fakes: FakeMediaServices, camille: FakeUser) -> None:
    with pytest.raises(MediaNotFoundError):
        await update_media(
            caller=caller_of(camille),
            media_id=uuid.uuid4(),
            alt_text=ALT_TEXT,
            services=fakes.services,
        )


async def test_refuses_a_viewer(fakes: FakeMediaServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    lamp = fakes.media.add(workspace_id=workspace_id, created_at=START)
    viewer = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_id, role=Role.VIEWER
    )

    with pytest.raises(MediaRoleNotAllowedError):
        await update_media(
            caller=caller_of(viewer), media_id=lamp.id, alt_text=ALT_TEXT, services=fakes.services
        )

    assert fakes.media.of(workspace_id)[0].alt_text is None


async def test_refuses_a_token_of_an_account_that_no_longer_exists(
    fakes: FakeMediaServices,
) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await update_media(
            caller=caller, media_id=uuid.uuid4(), alt_text=ALT_TEXT, services=fakes.services
        )
