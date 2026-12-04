"""Tests of the change of a draft, on in-memory doubles."""

import uuid
from datetime import timedelta

import pytest

from fanal.application.posts.errors import (
    PostNotEditableError,
    PostNotFoundError,
    RoleNotAllowedError,
    UnknownAccountsError,
    UnknownMediaError,
)
from fanal.application.posts.ports import PostChanges
from fanal.application.posts.update_post import update_post
from fanal.domain.posts import EDITABLE_STATUSES, PostStatus, RepeatRule
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

LATER = timedelta(hours=3)
"""Time between the writing of the draft and its change."""

NOT_EDITABLE = sorted(set(PostStatus) - EDITABLE_STATUSES)
"""Statuses of the posts that their team can no longer change."""


@pytest.fixture
def draft(fakes: FakePostServices, camille: FakeUser) -> FakePost:
    """Draft of Camille on the Facebook account of Maison Lumen, planned in 5 days."""
    facebook = fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.FACEBOOK)
    post = fakes.posts.add_post(
        workspace_id=workspace_of(camille),
        author=camille,
        title="Bonne année 2027",
        scheduled_at=START + timedelta(days=5),
        accounts=[facebook],
        updated_at=START,
    )
    fakes.auth.clock.advance(LATER)
    return post


async def test_changes_the_values_given_and_keeps_the_others(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    changes = PostChanges(title="  Bonne année ! ", body="Meilleurs vœux.")

    post = await update_post(
        caller=caller_of(camille), post_id=draft.id, changes=changes, services=fakes.services
    )

    assert (post.title, post.body) == ("Bonne année !", "Meilleurs vœux.")
    assert post.scheduled_at == START + timedelta(days=5)
    assert [target.network for target in post.targets] == [Network.FACEBOOK]
    assert post.updated_at == START + LATER
    assert fakes.posts.locked == [draft.id]
    assert fakes.auth.unit_of_work.commits == 1


async def test_clears_the_title_and_the_date(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    changes = PostChanges(title=" ", scheduled_at=None)

    post = await update_post(
        caller=caller_of(camille), post_id=draft.id, changes=changes, services=fakes.services
    )

    assert (post.title, post.scheduled_at) == (None, None)


async def test_replaces_the_accounts(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    workspace_id = workspace_of(camille)
    linkedin = fakes.posts.add_account(workspace_id=workspace_id, network=Network.LINKEDIN)
    x = fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    changes = PostChanges(account_ids=(x.id, linkedin.id, x.id))

    post = await update_post(
        caller=caller_of(camille), post_id=draft.id, changes=changes, services=fakes.services
    )

    assert [target.network for target in post.targets] == [Network.LINKEDIN, Network.X]
    assert draft.account_ids == [x.id, linkedin.id]


async def test_removes_every_account(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    post = await update_post(
        caller=caller_of(camille),
        post_id=draft.id,
        changes=PostChanges(account_ids=()),
        services=fakes.services,
    )

    assert post.targets == ()


async def test_lets_another_editor_change_the_draft(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    editor = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )

    post = await update_post(
        caller=caller_of(editor),
        post_id=draft.id,
        changes=PostChanges(body="Repris par Hugo."),
        services=fakes.services,
    )

    assert post.body == "Repris par Hugo."
    assert post.author is not None
    assert post.author.id == camille.id


async def test_changes_a_post_sent_back_by_a_review(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    draft.status = PostStatus.CHANGES_REQUESTED

    post = await update_post(
        caller=caller_of(camille),
        post_id=draft.id,
        changes=PostChanges(body="Corrigé."),
        services=fakes.services,
    )

    assert (post.body, post.status) == ("Corrigé.", PostStatus.CHANGES_REQUESTED)


@pytest.mark.parametrize("status", NOT_EDITABLE)
async def test_refuses_a_post_that_left_the_drafts(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost, status: PostStatus
) -> None:
    draft.status = status

    with pytest.raises(PostNotEditableError) as refused:
        await update_post(
            caller=caller_of(camille),
            post_id=draft.id,
            changes=PostChanges(body="Trop tard."),
            services=fakes.services,
        )

    assert refused.value.status is status
    assert draft.body != "Trop tard."
    assert fakes.auth.unit_of_work.commits == 0


async def test_refuses_a_viewer(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    with pytest.raises(RoleNotAllowedError):
        await update_post(
            caller=caller_of(viewer),
            post_id=draft.id,
            changes=PostChanges(body="Non."),
            services=fakes.services,
        )
    assert fakes.posts.locked == []


async def test_hides_the_posts_of_another_workspace(
    fakes: FakePostServices, draft: FakePost
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    with pytest.raises(PostNotFoundError):
        await update_post(
            caller=caller_of(other),
            post_id=draft.id,
            changes=PostChanges(body="Piraté."),
            services=fakes.services,
        )
    assert draft.body != "Piraté."


async def test_refuses_an_unknown_post(fakes: FakePostServices, camille: FakeUser) -> None:
    with pytest.raises(PostNotFoundError):
        await update_post(
            caller=caller_of(camille),
            post_id=uuid.uuid4(),
            changes=PostChanges(),
            services=fakes.services,
        )


async def test_refuses_the_accounts_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = fakes.posts.add_account(workspace_id=workspace_of(other), network=Network.X)
    accounts_before = list(draft.account_ids)

    with pytest.raises(UnknownAccountsError):
        await update_post(
            caller=caller_of(camille),
            post_id=draft.id,
            changes=PostChanges(account_ids=(theirs.id,)),
            services=fakes.services,
        )
    assert draft.account_ids == accounts_before


async def test_sets_then_clears_the_repetition(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    caller = caller_of(camille)

    repeated = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(repeat_rule=RepeatRule.DAILY),
        services=fakes.services,
    )
    kept = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(body="Autre texte."),
        services=fakes.services,
    )
    cleared = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(repeat_rule=None),
        services=fakes.services,
    )

    assert repeated.repeat_rule is RepeatRule.DAILY
    assert kept.repeat_rule is RepeatRule.DAILY
    assert cleared.repeat_rule is None


async def test_replaces_keeps_then_removes_the_thread(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    caller = caller_of(camille)

    replaced = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(thread=("Réponse 1", "", "Réponse 2")),
        services=fakes.services,
    )
    kept = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(body="Autre texte."),
        services=fakes.services,
    )
    reordered = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(thread=("Réponse 2", "Réponse 1")),
        services=fakes.services,
    )
    removed = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(thread=("   ",)),
        services=fakes.services,
    )

    assert replaced.thread == ("Réponse 1", "Réponse 2")
    assert kept.thread == ("Réponse 1", "Réponse 2")
    assert reordered.thread == ("Réponse 2", "Réponse 1")
    assert removed.thread == ()


async def test_replaces_keeps_then_removes_the_media(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    caller = caller_of(camille)
    workspace_id = workspace_of(camille)
    lamp = fakes.posts.add_media(workspace_id=workspace_id, name="Suspension Opaline")
    oven = fakes.posts.add_media(workspace_id=workspace_id, name="Le four")

    replaced = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(media_ids=(lamp.id, oven.id, lamp.id)),
        services=fakes.services,
    )
    kept = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(body="Autre texte."),
        services=fakes.services,
    )
    reordered = await update_post(
        caller=caller,
        post_id=draft.id,
        changes=PostChanges(media_ids=(oven.id, lamp.id)),
        services=fakes.services,
    )
    removed = await update_post(
        caller=caller, post_id=draft.id, changes=PostChanges(media_ids=()), services=fakes.services
    )

    assert replaced.media == (lamp, oven)
    assert kept.media == (lamp, oven)
    assert reordered.media == (oven, lamp)
    assert removed.media == ()


async def test_refuses_the_media_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser, draft: FakePost
) -> None:
    lamp = fakes.posts.add_media(workspace_id=workspace_of(camille))
    draft.media_ids = [lamp.id]
    other = fakes.posts.add_media(workspace_id=uuid.uuid4())

    with pytest.raises(UnknownMediaError) as refusal:
        await update_post(
            caller=caller_of(camille),
            post_id=draft.id,
            changes=PostChanges(media_ids=(other.id,)),
            services=fakes.services,
        )

    assert refusal.value.media_ids == {other.id}
    assert draft.media_ids == [lamp.id]
