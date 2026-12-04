"""Tests of the repository of the media on the migrated database: their order, their description
and the isolation of the workspaces."""

import uuid
from collections.abc import AsyncIterator
from datetime import timedelta

import pytest
from sqlalchemy import Engine
from sqlalchemy.ext.asyncio import AsyncSession

from fanal.adapters.database.models import Workspace
from fanal.adapters.database.repositories.media import SqlMediaRepository
from fanal.application.media.ports import NewMedia, StoredMedia
from tests.adapters.database.utils import rolled_back_session
from tests.application.auth.fakes import START

pytestmark = [pytest.mark.database, pytest.mark.anyio]


@pytest.fixture
async def session(migrated_engine: Engine) -> AsyncIterator[AsyncSession]:
    """Async session inside a transaction rolled back after the test."""
    async with rolled_back_session(migrated_engine) as test_session:
        yield test_session


async def add_workspace(session: AsyncSession, name: str) -> Workspace:
    """Save an empty workspace."""
    workspace = Workspace(name=name)
    session.add(workspace)
    await session.flush()
    return workspace


def new_media(workspace: Workspace, name: str = "Suspension Opaline") -> NewMedia:
    """Return the values of a photo of a workspace, under a new key."""
    return NewMedia(
        name=name,
        mime_type="image/jpeg",
        size=2_457_600,
        key=f"{workspace.id}/{uuid.uuid4()}.jpg",
    )


async def test_saves_and_finds_a_media(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    media = new_media(lumen)
    repository = SqlMediaRepository(session)

    media_id = await repository.create(workspace_id=lumen.id, media=media, now=START)

    assert await repository.find(workspace_id=lumen.id, media_id=media_id) == StoredMedia(
        id=media_id,
        name="Suspension Opaline",
        mime_type="image/jpeg",
        size=2_457_600,
        alt_text=None,
        key=media.key,
        created_at=START,
    )


async def test_lists_the_media_the_last_created_first_then_by_name(
    session: AsyncSession,
) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    repository = SqlMediaRepository(session)
    for name, created_at in [
        ("Le four", START),
        ("Verrier au travail", START + timedelta(days=1)),
        ("Teintes ambre", START + timedelta(days=1)),
    ]:
        await repository.create(workspace_id=lumen.id, media=new_media(lumen, name), now=created_at)

    media = await repository.search(workspace_id=lumen.id)

    assert [item.name for item in media] == ["Teintes ambre", "Verrier au travail", "Le four"]


async def test_describes_a_media(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    repository = SqlMediaRepository(session)
    media_id = await repository.create(workspace_id=lumen.id, media=new_media(lumen), now=START)
    await repository.find(workspace_id=lumen.id, media_id=media_id)

    await repository.update_alt_text(workspace_id=lumen.id, media_id=media_id, alt_text="Le four")
    described = await repository.find(workspace_id=lumen.id, media_id=media_id)
    await repository.update_alt_text(workspace_id=lumen.id, media_id=media_id, alt_text=None)
    cleared = await repository.find(workspace_id=lumen.id, media_id=media_id)

    assert described is not None
    assert described.alt_text == "Le four"
    assert cleared is not None
    assert cleared.alt_text is None


async def test_keeps_each_workspace_to_itself(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")
    other = await add_workspace(session, "Autre marque")
    repository = SqlMediaRepository(session)
    media_id = await repository.create(workspace_id=lumen.id, media=new_media(lumen), now=START)

    await repository.update_alt_text(workspace_id=other.id, media_id=media_id, alt_text="Volé")

    assert await repository.search(workspace_id=other.id) == []
    assert await repository.find(workspace_id=other.id, media_id=media_id) is None
    found = await repository.find(workspace_id=lumen.id, media_id=media_id)
    assert found is not None
    assert found.alt_text is None


async def test_finds_no_unknown_media(session: AsyncSession) -> None:
    lumen = await add_workspace(session, "Maison Lumen")

    found = await SqlMediaRepository(session).find(workspace_id=lumen.id, media_id=uuid.uuid4())

    assert found is None
