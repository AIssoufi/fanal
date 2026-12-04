"""Tests of the list of the posts of a workspace, on in-memory doubles."""

import uuid
from datetime import timedelta

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.list_posts import list_posts, normalize_filters
from fanal.application.posts.ports import PostFilters
from fanal.domain.posts import PostSort, PostStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, titles, workspace_of

pytestmark = pytest.mark.anyio

DRAFTS = PostFilters(statuses=frozenset({PostStatus.DRAFT}))
"""Filters of the screen "Brouillons"."""


async def test_lists_the_posts_of_the_workspace_the_last_changed_first(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    fakes.posts.add_post(workspace_id=workspace_id, title="Ancien", updated_at=START)
    fakes.posts.add_post(
        workspace_id=workspace_id, title="Récent", updated_at=START + timedelta(hours=1)
    )

    posts = await list_posts(
        caller=caller_of(camille), filters=PostFilters(), services=fakes.services
    )

    assert titles(posts) == ["Récent", "Ancien"]


async def test_never_lists_the_posts_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    fakes.posts.add_post(workspace_id=workspace_of(other), title="Autre", updated_at=START)
    fakes.posts.add_post(workspace_id=workspace_of(camille), title="Nôtre", updated_at=START)

    posts = await list_posts(
        caller=caller_of(camille), filters=PostFilters(), services=fakes.services
    )

    assert titles(posts) == ["Nôtre"]


async def test_keeps_the_statuses_asked(fakes: FakePostServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    for status in PostStatus:
        fakes.posts.add_post(
            workspace_id=workspace_id, title=status.value, status=status, updated_at=START
        )

    posts = await list_posts(caller=caller_of(camille), filters=DRAFTS, services=fakes.services)
    reviewed = await list_posts(
        caller=caller_of(camille),
        filters=PostFilters(
            statuses=frozenset({PostStatus.PENDING_REVIEW, PostStatus.CHANGES_REQUESTED})
        ),
        services=fakes.services,
    )

    assert titles(posts) == ["draft"]
    assert set(titles(reviewed)) == {"changes_requested", "pending_review"}


async def test_keeps_the_posts_of_a_network(fakes: FakePostServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    linkedin = fakes.posts.add_account(workspace_id=workspace_id, network=Network.LINKEDIN)
    tiktok = fakes.posts.add_account(workspace_id=workspace_id, network=Network.TIKTOK)
    fakes.posts.add_post(
        workspace_id=workspace_id, title="Les deux", accounts=[linkedin, tiktok], updated_at=START
    )
    fakes.posts.add_post(
        workspace_id=workspace_id, title="TikTok", accounts=[tiktok], updated_at=START
    )
    fakes.posts.add_post(workspace_id=workspace_id, title="Aucun", updated_at=START)

    posts = await list_posts(
        caller=caller_of(camille),
        filters=PostFilters(networks=frozenset({Network.LINKEDIN})),
        services=fakes.services,
    )

    assert titles(posts) == ["Les deux"]


@pytest.mark.parametrize(
    ("query", "found"),
    [
        ("live", ["Live depuis l’atelier"]),
        ("  VERRE  ", ["Fil"]),
        ("soufflé", ["Fil"]),
        ("étape 3", ["Fil"]),
        ("opaline", []),
        ("   ", ["Fil", "Live depuis l’atelier", None]),
    ],
)
async def test_searches_the_title_the_body_and_the_thread(
    fakes: FakePostServices, camille: FakeUser, query: str, found: list[str | None]
) -> None:
    workspace_id = workspace_of(camille)
    fakes.posts.add_post(
        workspace_id=workspace_id,
        title="Fil",
        body="Le verre soufflé.",
        thread=["Étape 2", "étape 3"],
        updated_at=START + timedelta(hours=2),
    )
    fakes.posts.add_post(
        workspace_id=workspace_id,
        title="Live depuis l’atelier",
        updated_at=START + timedelta(hours=1),
    )
    fakes.posts.add_post(workspace_id=workspace_id, title=None, body="Sans titre", updated_at=START)

    posts = await list_posts(
        caller=caller_of(camille), filters=PostFilters(query=query), services=fakes.services
    )

    assert titles(posts) == found


async def test_sorts_by_planned_date_the_posts_without_date_last(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    fakes.posts.add_post(workspace_id=workspace_id, title="Sans date", updated_at=START)
    fakes.posts.add_post(
        workspace_id=workspace_id,
        title="Dans 5 jours",
        scheduled_at=START + timedelta(days=5),
        updated_at=START,
    )
    fakes.posts.add_post(
        workspace_id=workspace_id,
        title="Demain",
        scheduled_at=START + timedelta(days=1),
        updated_at=START,
    )

    posts = await list_posts(
        caller=caller_of(camille),
        filters=PostFilters(sort=PostSort.SCHEDULED),
        services=fakes.services,
    )

    assert titles(posts) == ["Demain", "Dans 5 jours", "Sans date"]


async def test_lets_a_viewer_read_the_posts(fakes: FakePostServices, camille: FakeUser) -> None:
    workspace_id = workspace_of(camille)
    viewer = fakes.add_member(
        email="lea@maisonlumen.fr", workspace_id=workspace_id, role=Role.VIEWER
    )
    fakes.posts.add_post(workspace_id=workspace_id, updated_at=START)

    posts = await list_posts(caller=caller_of(viewer), filters=DRAFTS, services=fakes.services)

    assert len(posts) == 1


async def test_refuses_a_token_of_an_account_that_no_longer_exists(
    fakes: FakePostServices,
) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError, match="no account"):
        await list_posts(caller=caller, filters=DRAFTS, services=fakes.services)


async def test_refuses_a_user_without_workspace(fakes: FakePostServices) -> None:
    alone = fakes.auth.accounts.add_user(email="seul@exemple.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await list_posts(caller=caller_of(alone), filters=DRAFTS, services=fakes.services)


@pytest.mark.parametrize(
    ("query", "normalized"),
    [(None, None), ("", None), (" \t", None), ("  live ", "live"), ("Fil", "Fil")],
)
def test_searches_the_text_without_its_surrounding_blanks(
    query: str | None, normalized: str | None
) -> None:
    filters = PostFilters(query=query, sort=PostSort.SCHEDULED)

    assert normalize_filters(filters) == PostFilters(query=normalized, sort=PostSort.SCHEDULED)
