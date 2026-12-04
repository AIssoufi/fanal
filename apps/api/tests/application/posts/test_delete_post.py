"""Tests of the deletion of a draft, on in-memory doubles."""

import uuid

import pytest

from fanal.application.posts.delete_post import delete_post
from fanal.application.posts.errors import (
    PostNotEditableError,
    PostNotFoundError,
    RoleNotAllowedError,
)
from fanal.domain.posts import EDITABLE_STATUSES, PostStatus
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

NOT_EDITABLE = sorted(set(PostStatus) - EDITABLE_STATUSES)
"""Statuses of the posts that their team can no longer delete."""


@pytest.mark.parametrize("status", sorted(EDITABLE_STATUSES))
async def test_deletes_a_draft_for_the_whole_team(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    workspace_id = workspace_of(camille)
    post = fakes.posts.add_post(workspace_id=workspace_id, status=status, updated_at=START)
    kept = fakes.posts.add_post(workspace_id=workspace_id, title="Gardé", updated_at=START)
    editor = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_id, role=Role.EDITOR
    )

    await delete_post(caller=caller_of(editor), post_id=post.id, services=fakes.services)

    assert fakes.posts.posts == [kept]
    assert fakes.posts.locked == [post.id]
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize("status", NOT_EDITABLE)
async def test_refuses_a_post_that_left_the_drafts(
    fakes: FakePostServices, camille: FakeUser, status: PostStatus
) -> None:
    post = fakes.posts.add_post(workspace_id=workspace_of(camille), status=status, updated_at=START)

    with pytest.raises(PostNotEditableError):
        await delete_post(caller=caller_of(camille), post_id=post.id, services=fakes.services)
    assert fakes.posts.posts == [post]


async def test_refuses_a_viewer(fakes: FakePostServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    post = fakes.posts.add_post(workspace_id=workspace_id, updated_at=START)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_id, role=Role.VIEWER
    )

    with pytest.raises(RoleNotAllowedError):
        await delete_post(caller=caller_of(viewer), post_id=post.id, services=fakes.services)
    assert fakes.posts.posts == [post]


async def test_hides_the_posts_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = fakes.posts.add_post(workspace_id=workspace_of(camille), updated_at=START)
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    with pytest.raises(PostNotFoundError):
        await delete_post(caller=caller_of(other), post_id=post.id, services=fakes.services)
    assert fakes.posts.posts == [post]


async def test_refuses_a_post_already_deleted(fakes: FakePostServices, camille: FakeUser) -> None:
    with pytest.raises(PostNotFoundError):
        await delete_post(caller=caller_of(camille), post_id=uuid.uuid4(), services=fakes.services)
