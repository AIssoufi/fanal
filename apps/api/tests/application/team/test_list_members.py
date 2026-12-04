"""Tests of the reading of the team, on in-memory doubles."""

import uuid

import pytest

from fanal.application.auth.errors import InvalidAccessTokenError, NoWorkspaceError
from fanal.application.auth.ports import AccessClaims
from fanal.application.team.list_members import list_members
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeUser
from tests.application.team.fakes import FakeTeamServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio


async def test_lists_the_team_of_the_accounts_mockup(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser
) -> None:
    members = await list_members(caller=caller_of(camille), services=fakes.services)

    assert [(m.user_id, m.name, m.email, m.role, m.requires_review) for m in members] == [
        (camille.id, "Camille Roux", "camille@maisonlumen.fr", Role.ADMIN, False),
        (hugo.id, "Hugo Martin", "hugo@maisonlumen.fr", Role.EDITOR, True),
    ]


async def test_lets_a_viewer_read_the_team(fakes: FakeTeamServices, camille: FakeUser) -> None:
    paul = fakes.add_member(
        email="paul@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=Role.VIEWER,
        name="Paul Lefèvre",
    )

    members = await list_members(caller=caller_of(paul), services=fakes.services)

    assert [member.name for member in members] == ["Camille Roux", "Hugo Martin", "Paul Lefèvre"]


async def test_keeps_each_workspace_to_itself(fakes: FakeTeamServices) -> None:
    other = fakes.auth.accounts.add_user(email="nina@atelier-nord.fr", workspace="Atelier Nord")

    members = await list_members(caller=caller_of(other), services=fakes.services)

    assert [member.email for member in members] == ["nina@atelier-nord.fr"]


async def test_refuses_a_caller_without_a_workspace(fakes: FakeTeamServices) -> None:
    lonely = fakes.auth.accounts.add_user(email="lea@maisonlumen.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await list_members(caller=caller_of(lonely), services=fakes.services)


async def test_refuses_a_token_of_an_account_gone(fakes: FakeTeamServices) -> None:
    ghost = AccessClaims(user_id=uuid.uuid4(), session_id=uuid.uuid4())

    with pytest.raises(InvalidAccessTokenError):
        await list_members(caller=ghost, services=fakes.services)
