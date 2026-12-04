"""Tests of the reading of one post, on in-memory doubles."""

import uuid

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import PostNotFoundError
from fanal.application.posts.get_post import get_post
from fanal.domain.posts import PostStatus, RepeatRule
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio


@pytest.mark.parametrize("status", list(PostStatus))
async def test_reads_a_post_of_the_workspace_whatever_its_status(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    workspace_id = workspace_of(camille)
    account = fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    post = fakes.posts.add_post(
        workspace_id=workspace_id,
        author=camille,
        status=status,
        accounts=[account],
        thread=["Étape 2"],
        repeat_rule=RepeatRule.DAILY,
        updated_at=START,
    )

    found = await get_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)

    assert found == fakes.posts.stored(post)
    assert found.repeat_rule is RepeatRule.DAILY
    assert fakes.posts.locked == []
    assert fakes.auth.unit_of_work.commits == 0


async def test_a_viewer_reads_the_posts(fakes: FakePostServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    post = fakes.posts.add_post(workspace_id=workspace_id, updated_at=START)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_id, role=Role.VIEWER
    )

    found = await get_post(caller=caller_of(viewer), post_id=post.id, services=fakes.services)

    assert found.id == post.id


async def test_hides_a_post_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = fakes.posts.add_post(workspace_id=workspace_of(camille), updated_at=START)
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    with pytest.raises(PostNotFoundError):
        await get_post(caller=caller_of(other), post_id=post.id, services=fakes.services)


async def test_refuses_an_unknown_post(fakes: FakePostServices, camille: FakeUser) -> None:
    with pytest.raises(PostNotFoundError):
        await get_post(caller=caller_of(camille), post_id=uuid.uuid4(), services=fakes.services)


async def test_refuses_a_token_of_an_account_that_no_longer_exists(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = fakes.posts.add_post(workspace_id=workspace_of(camille), updated_at=START)
    ghost = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError, match="no account"):
        await get_post(caller=ghost, post_id=post.id, services=fakes.services)


async def test_refuses_a_user_without_workspace(fakes: FakePostServices) -> None:
    loner = fakes.auth.accounts.add_user(email="solo@exemple.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await get_post(caller=caller_of(loner), post_id=uuid.uuid4(), services=fakes.services)
