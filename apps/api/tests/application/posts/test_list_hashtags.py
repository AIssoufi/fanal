"""Tests of the hashtags that a team uses, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import NoWorkspaceError
from fanal.application.posts.list_hashtags import list_hashtags
from fanal.domain.hashtags import HashtagUse
from fanal.domain.posts import PostStatus
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio


def write(
    fakes: FakePostServices,
    owner: FakeUser,
    body: str,
    *,
    status: PostStatus = PostStatus.DRAFT,
    thread: tuple[str, ...] = (),
) -> None:
    """Save a post of the workspace of `owner` with this text, status and thread."""
    fakes.posts.add_post(
        workspace_id=workspace_of(owner),
        author=owner,
        body=body,
        status=status,
        thread=thread,
        updated_at=START - timedelta(hours=1),
    )


async def test_counts_the_hashtags_of_every_post_of_the_team(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    write(fakes, camille, "Arrivage #artisanat #luminaire")
    write(fakes, camille, "Ouvert samedi", thread=("#artisanat toujours",))
    write(fakes, camille, "#Artisanat programmé", status=PostStatus.SCHEDULED)
    write(fakes, camille, "#faitmain publié", status=PostStatus.PUBLISHED)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    hashtags = await list_hashtags(caller=caller_of(viewer), limit=6, services=fakes.services)

    assert hashtags == [
        HashtagUse(tag="#artisanat", uses=3),
        HashtagUse(tag="#faitmain", uses=1),
        HashtagUse(tag="#luminaire", uses=1),
    ]


async def test_keeps_the_hashtags_of_another_workspace_out(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    ines = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    write(fakes, ines, "#ceramique")

    assert await list_hashtags(caller=caller_of(camille), limit=6, services=fakes.services) == []


async def test_returns_the_most_used_up_to_the_limit(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    write(fakes, camille, "#a #b")
    write(fakes, camille, "#b")

    hashtags = await list_hashtags(caller=caller_of(camille), limit=1, services=fakes.services)

    assert hashtags == [HashtagUse(tag="#b", uses=2)]


async def test_refuses_a_caller_without_workspace(fakes: FakePostServices) -> None:
    alone = fakes.auth.accounts.add_user(email="sam@example.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await list_hashtags(caller=caller_of(alone), limit=6, services=fakes.services)
