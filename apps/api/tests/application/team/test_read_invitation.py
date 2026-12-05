"""Tests of the reading of an invitation, on in-memory doubles."""

from datetime import datetime, timedelta

import pytest

from fanal.application.team.errors import InvitationNotFoundError
from fanal.application.team.read_invitation import InvitationPreview, read_invitation
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.team.fakes import (
    INVITATION_TOKEN,
    LEA_EMAIL,
    FakeTeamServices,
    workspace_of,
)

pytestmark = pytest.mark.anyio


async def test_tells_who_invites_lea_and_where(fakes: FakeTeamServices, camille: FakeUser) -> None:
    fakes.invitations.add(workspace_id=workspace_of(camille), invited_by_id=camille.id)

    preview = await read_invitation(token=INVITATION_TOKEN, services=fakes.services)

    assert preview == InvitationPreview(
        email=LEA_EMAIL,
        workspace_name="Maison Lumen",
        invited_by="Camille Roux",
        role=Role.EDITOR,
        requires_review=True,
        expires_at=START + timedelta(days=7),
        has_account=False,
    )
    assert fakes.invitations.locked == []


async def test_tells_an_address_with_an_account_and_an_inviter_gone(
    fakes: FakeTeamServices, camille: FakeUser
) -> None:
    fakes.auth.accounts.add_user(email=LEA_EMAIL, workspace=None)
    fakes.invitations.add(workspace_id=workspace_of(camille), invited_by_id=None)

    preview = await read_invitation(token=INVITATION_TOKEN, services=fakes.services)

    assert (preview.has_account, preview.invited_by) == (True, None)


async def test_stays_open_until_the_last_second(fakes: FakeTeamServices, camille: FakeUser) -> None:
    fakes.invitations.add(
        workspace_id=workspace_of(camille), expires_at=START + timedelta(seconds=1)
    )

    preview = await read_invitation(token=INVITATION_TOKEN, services=fakes.services)

    assert preview.email == LEA_EMAIL


@pytest.mark.parametrize(
    ("token", "expires_at", "accepted"),
    [
        ("autre-jeton", START + timedelta(days=7), False),
        (INVITATION_TOKEN, START, False),
        (INVITATION_TOKEN, START - timedelta(days=1), False),
        (INVITATION_TOKEN, START + timedelta(days=7), True),
        ("", START + timedelta(days=7), False),
    ],
)
async def test_refuses_an_unknown_expired_or_accepted_invitation(
    fakes: FakeTeamServices, camille: FakeUser, token: str, expires_at: datetime, accepted: bool
) -> None:
    fakes.invitations.add(
        workspace_id=workspace_of(camille),
        expires_at=expires_at,
        accepted_at=START if accepted else None,
    )

    with pytest.raises(InvitationNotFoundError):
        await read_invitation(token=token, services=fakes.services)
