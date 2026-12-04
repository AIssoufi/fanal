"""Tests of the writing of a new draft, on in-memory doubles."""

import uuid
from dataclasses import replace
from datetime import timedelta

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.create_post import create_post
from fanal.application.posts.errors import (
    RoleNotAllowedError,
    UnknownAccountsError,
    UnknownMediaError,
)
from fanal.application.posts.ports import NewPost, PostAuthor
from fanal.domain.posts import PostStatus, RepeatRule, TargetStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

PLANNED_AT = START + timedelta(days=1)
"""Planned date of the drafts of the tests."""


def new_post(*account_ids: uuid.UUID, title: str | None = "Live depuis l’atelier") -> NewPost:
    """Return the values of a new post on these accounts."""
    return NewPost(
        title=title,
        body="Rendez-vous jeudi à 17 h 30.",
        scheduled_at=PLANNED_AT,
        account_ids=account_ids,
    )


async def test_saves_a_draft_of_the_caller(fakes: FakePostServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    youtube = fakes.posts.add_account(workspace_id=workspace_id, network=Network.YOUTUBE)
    tiktok = fakes.posts.add_account(workspace_id=workspace_id, network=Network.TIKTOK)

    post = await create_post(
        caller=caller_of(camille), post=new_post(youtube.id, tiktok.id), services=fakes.services
    )

    assert post.status is PostStatus.DRAFT
    assert (post.title, post.body, post.scheduled_at) == (
        "Live depuis l’atelier",
        "Rendez-vous jeudi à 17 h 30.",
        PLANNED_AT,
    )
    assert post.author == PostAuthor(id=camille.id, name="Camille Roux")
    assert [target.network for target in post.targets] == [Network.YOUTUBE, Network.TIKTOK]
    assert all(target.status is TargetStatus.PENDING for target in post.targets)
    assert (post.created_at, post.updated_at) == (START, START)
    assert fakes.posts.by_id(post.id) is not None
    assert fakes.auth.unit_of_work.commits == 1


async def test_saves_a_draft_without_title_date_nor_account(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    empty = NewPost(title="   ", body="", scheduled_at=None, account_ids=())

    post = await create_post(caller=caller_of(camille), post=empty, services=fakes.services)

    assert (post.title, post.body, post.scheduled_at, post.targets) == (None, "", None, ())


async def test_trims_the_title_and_counts_each_account_once(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    account = fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)

    post = await create_post(
        caller=caller_of(camille),
        post=new_post(account.id, account.id, title="  Fil : 5 étapes  "),
        services=fakes.services,
    )

    assert post.title == "Fil : 5 étapes"
    assert [target.account_id for target in post.targets] == [account.id]


async def test_lets_an_editor_write_a_draft(fakes: FakePostServices, camille: FakeUser) -> None:
    editor = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )

    post = await create_post(caller=caller_of(editor), post=new_post(), services=fakes.services)

    assert post.author == PostAuthor(id=editor.id, name="Hugo Martin")


async def test_refuses_a_viewer(fakes: FakePostServices, camille: FakeUser) -> None:
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    with pytest.raises(RoleNotAllowedError):
        await create_post(caller=caller_of(viewer), post=new_post(), services=fakes.services)
    assert fakes.posts.posts == []
    assert fakes.auth.unit_of_work.commits == 0


async def test_refuses_the_accounts_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    ours = fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.FACEBOOK)
    theirs = fakes.posts.add_account(workspace_id=workspace_of(other), network=Network.FACEBOOK)
    unknown = uuid.uuid4()

    with pytest.raises(UnknownAccountsError) as refused:
        await create_post(
            caller=caller_of(camille),
            post=new_post(ours.id, theirs.id, unknown),
            services=fakes.services,
        )

    assert refused.value.account_ids == {theirs.id, unknown}
    assert fakes.posts.posts == []


async def test_refuses_a_token_of_an_account_that_no_longer_exists(
    fakes: FakePostServices,
) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await create_post(caller=caller, post=new_post(), services=fakes.services)


async def test_refuses_a_user_without_workspace(fakes: FakePostServices) -> None:
    alone = fakes.auth.accounts.add_user(email="seul@exemple.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await create_post(caller=caller_of(alone), post=new_post(), services=fakes.services)


async def test_saves_a_single_post_by_default(fakes: FakePostServices, camille: FakeUser) -> None:
    post = await create_post(caller=caller_of(camille), post=new_post(), services=fakes.services)

    assert post.repeat_rule is None


async def test_keeps_the_daily_repetition_without_scheduling_the_draft(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    values = NewPost(
        title=None,
        body="Ouvert ce matin.",
        scheduled_at=PLANNED_AT,
        account_ids=(),
        repeat_rule=RepeatRule.DAILY,
    )

    post = await create_post(caller=caller_of(camille), post=values, services=fakes.services)

    assert post.repeat_rule is RepeatRule.DAILY
    assert post.status is PostStatus.DRAFT


async def test_saves_the_thread_without_its_blank_messages(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    values = NewPost(
        title=None,
        body="Comment naît une suspension en verre soufflé ?",
        scheduled_at=None,
        account_ids=(),
        thread=("Le verrier cueille le verre.", "  ", "On monte la douille."),
    )

    post = await create_post(caller=caller_of(camille), post=values, services=fakes.services)

    assert post.thread == ("Le verrier cueille le verre.", "On monte la douille.")


async def test_saves_a_single_post_without_thread(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await create_post(caller=caller_of(camille), post=new_post(), services=fakes.services)

    assert post.thread == ()


async def test_saves_the_media_in_their_order_each_once(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    lamp = fakes.posts.add_media(workspace_id=workspace_id, name="Suspension Opaline")
    oven = fakes.posts.add_media(workspace_id=workspace_id, name="Le four")

    post = await create_post(
        caller=caller_of(camille),
        post=replace(new_post(), media_ids=(oven.id, lamp.id, oven.id)),
        services=fakes.services,
    )

    assert post.media == (oven, lamp)


async def test_saves_a_post_without_media_by_default(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    post = await create_post(caller=caller_of(camille), post=new_post(), services=fakes.services)

    assert post.media == ()


async def test_refuses_the_media_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    lamp = fakes.posts.add_media(workspace_id=workspace_of(camille))
    other = fakes.posts.add_media(workspace_id=uuid.uuid4())
    unknown = uuid.uuid4()

    with pytest.raises(UnknownMediaError) as refusal:
        await create_post(
            caller=caller_of(camille),
            post=replace(new_post(), media_ids=(lamp.id, other.id, unknown)),
            services=fakes.services,
        )

    assert refusal.value.media_ids == {other.id, unknown}
    assert fakes.posts.posts == []
