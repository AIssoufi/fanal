"""Tests of the search of the accounts to mention, on in-memory doubles."""

import uuid

import pytest

from fanal.adapters.publishers.simulator_mentions import SimulatorMentionDirectory
from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.search_mentions import search_mentions
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeUser
from tests.application.posts.fakes import FakePostServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

DIRECTORY = SimulatorMentionDirectory()


async def test_searches_the_directory(fakes: FakePostServices, camille: FakeUser) -> None:
    accounts = await search_mentions(
        caller=caller_of(camille),
        query="garnier",
        limit=5,
        services=fakes.services,
        directory=DIRECTORY,
    )

    assert [account.handle for account in accounts] == ["@paulgarnier"]


async def test_a_viewer_searches_too(fakes: FakePostServices, camille: FakeUser) -> None:
    viewer = fakes.add_member(
        email="ines@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )

    accounts = await search_mentions(
        caller=caller_of(viewer), query="", limit=2, services=fakes.services, directory=DIRECTORY
    )

    assert [account.handle for account in accounts] == ["@atelierverriers", "@villedelyon"]


async def test_refuses_a_caller_without_workspace(fakes: FakePostServices) -> None:
    alone = fakes.auth.accounts.add_user(email="sam@example.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await search_mentions(
            caller=caller_of(alone), query="", limit=5, services=fakes.services, directory=DIRECTORY
        )


async def test_refuses_a_token_of_a_removed_account(fakes: FakePostServices) -> None:
    caller = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await search_mentions(
            caller=caller, query="", limit=5, services=fakes.services, directory=DIRECTORY
        )
