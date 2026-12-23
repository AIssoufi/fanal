"""Tests of the invitation of a member, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import DemoAccountLockedError
from fanal.application.auth.tokens import hash_token
from fanal.application.emails.messages import SEND_EMAIL_JOB
from fanal.application.team.errors import (
    AlreadyMemberError,
    MemberElsewhereError,
    TeamRoleNotAllowedError,
)
from fanal.application.team.invite_member import InvitationCommand, invite_member
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DemoLock
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.team.fakes import LEA_EMAIL, FakeTeamServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

ACCEPTED_TOKEN = "ancien"  # noqa: S105 (token of the tests)
"""Token of an invitation of Léa that she accepted already."""

PENDING_TOKEN = "en-attente"  # noqa: S105 (token of the tests)
"""Token of an invitation of Léa still pending."""

LEA = InvitationCommand(email=LEA_EMAIL, role=Role.EDITOR, requires_review=True)
"""Invitation of the InviteMember mockup: Léa, editor whose posts go through a review."""


async def test_invites_lea_and_sends_her_the_link(
    fakes: FakeTeamServices, camille: FakeUser
) -> None:
    command = InvitationCommand(
        email=" Lea@MaisonLumen.fr ", role=Role.EDITOR, requires_review=True
    )

    sent = await invite_member(caller=caller_of(camille), command=command, services=fakes.services)

    expires_at = START + timedelta(days=7)
    assert (sent.email, sent.role, sent.requires_review, sent.expires_at) == (
        LEA_EMAIL,
        Role.EDITOR,
        True,
        expires_at,
    )
    [invitation] = fakes.invitations.invitations
    assert invitation.workspace_id == workspace_of(camille)
    assert (invitation.email, invitation.role, invitation.requires_review) == (
        LEA_EMAIL,
        Role.EDITOR,
        True,
    )
    assert (invitation.expires_at, invitation.invited_by_id) == (expires_at, camille.id)
    [job] = fakes.auth.jobs.jobs
    assert (job.kind, job.run_at, job.workspace_id) == (
        SEND_EMAIL_JOB,
        START,
        workspace_of(camille),
    )
    token = job.payload.pop("token")
    assert isinstance(token, str)
    assert hash_token(token) == invitation.token_hash
    assert job.payload == {
        "template": "invitation",
        "to": LEA_EMAIL,
        "inviter": "Camille Roux",
        "person_id": str(camille.id),
        "workspace": "Maison Lumen",
        "role": "editor",
        "requires_review": True,
    }
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize("role", [Role.ADMIN, Role.VIEWER])
async def test_drops_the_review_of_a_role_without_one(
    fakes: FakeTeamServices, camille: FakeUser, role: Role
) -> None:
    command = InvitationCommand(email=LEA_EMAIL, role=role, requires_review=True)

    sent = await invite_member(caller=caller_of(camille), command=command, services=fakes.services)

    assert sent.requires_review is False
    assert fakes.invitations.invitations[0].requires_review is False


async def test_replaces_the_pending_invitation_of_the_address(
    fakes: FakeTeamServices, camille: FakeUser
) -> None:
    accepted = fakes.invitations.add(
        workspace_id=workspace_of(camille), token=ACCEPTED_TOKEN, accepted_at=START
    )
    fakes.invitations.add(workspace_id=workspace_of(camille), token=PENDING_TOKEN)

    await invite_member(caller=caller_of(camille), command=LEA, services=fakes.services)

    kept = fakes.invitations.invitations
    assert len(kept) == 2
    assert kept[0] is accepted
    assert kept[1].token_hash not in {hash_token(ACCEPTED_TOKEN), hash_token(PENDING_TOKEN)}


async def test_lets_an_account_without_a_workspace_be_invited(
    fakes: FakeTeamServices, camille: FakeUser
) -> None:
    fakes.auth.accounts.add_user(email=LEA_EMAIL, workspace=None)

    sent = await invite_member(caller=caller_of(camille), command=LEA, services=fakes.services)

    assert sent.email == LEA_EMAIL


async def test_refuses_a_member_of_the_workspace(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser
) -> None:
    command = InvitationCommand(email=hugo.email, role=Role.VIEWER, requires_review=False)

    with pytest.raises(AlreadyMemberError):
        await invite_member(caller=caller_of(camille), command=command, services=fakes.services)
    assert fakes.invitations.invitations == []
    assert fakes.auth.jobs.jobs == []


async def test_refuses_an_account_of_another_workspace(
    fakes: FakeTeamServices, camille: FakeUser
) -> None:
    fakes.auth.accounts.add_user(email=LEA_EMAIL, workspace="Atelier Nord")

    with pytest.raises(MemberElsewhereError):
        await invite_member(caller=caller_of(camille), command=LEA, services=fakes.services)
    assert fakes.invitations.invitations == []


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_refuses_a_caller_who_is_not_admin(
    fakes: FakeTeamServices, camille: FakeUser, role: Role
) -> None:
    caller = fakes.add_member(
        email="paul@maisonlumen.fr", workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(TeamRoleNotAllowedError):
        await invite_member(caller=caller_of(caller), command=LEA, services=fakes.services)
    assert fakes.auth.jobs.jobs == []


@pytest.mark.parametrize("role", list(Role))
async def test_refuses_the_shared_demo_account_whatever_its_role(
    fakes: FakeTeamServices, camille: FakeUser, role: Role
) -> None:
    visitor = fakes.add_member(
        email=DEMO_VISITOR_EMAIL, workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(DemoAccountLockedError, match=DemoLock.INVITATION):
        await invite_member(caller=caller_of(visitor), command=LEA, services=fakes.services)
    assert fakes.invitations.invitations == []
    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.unit_of_work.commits == 0
