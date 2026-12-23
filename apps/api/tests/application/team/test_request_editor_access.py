"""Tests of the request of the editor role, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.errors import NoWorkspaceError, TooManyAttemptsError
from fanal.application.emails.messages import SEND_EMAIL_JOB
from fanal.application.team.errors import AccessNotNeededError, NoAdminError
from fanal.application.team.request_editor_access import request_editor_access
from fanal.domain.attempts import AttemptKind
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.team.fakes import FakeTeamServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio

INES_EMAIL = "ines@maisonlumen.fr"
"""Address of Inès Leroy, viewer of Maison Lumen."""

REQUESTS_A_DAY = 3
"""Requests that a member makes in a day before the next one waits."""


@pytest.fixture
def ines(fakes: FakeTeamServices, camille: FakeUser) -> FakeUser:
    """Inès Leroy, viewer of Maison Lumen, who asks for the editor role."""
    return fakes.add_member(
        email=INES_EMAIL, workspace_id=workspace_of(camille), role=Role.VIEWER, name="Inès Leroy"
    )


async def test_sends_the_request_of_ines_to_camille(
    fakes: FakeTeamServices, camille: FakeUser, ines: FakeUser
) -> None:
    sent = await request_editor_access(caller=caller_of(ines), services=fakes.services)

    assert sent.admin_name == "Camille Roux"
    [job] = fakes.auth.jobs.jobs
    assert (job.kind, job.run_at, job.workspace_id) == (
        SEND_EMAIL_JOB,
        START,
        workspace_of(camille),
    )
    assert job.payload == {
        "template": "access_request",
        "to": "camille@maisonlumen.fr",
        "recipient_id": str(camille.id),
        "admin": "Camille Roux",
        "requester": "Inès Leroy",
        "person_id": str(ines.id),
        "requester_email": INES_EMAIL,
        "workspace": "Maison Lumen",
    }
    assert fakes.auth.attempts.count(AttemptKind.ACCESS_REQUEST_BY_USER) == 1
    assert fakes.auth.unit_of_work.commits == 1


async def test_sends_it_to_the_admin_who_joined_first(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser, ines: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    await fakes.team.update_member(
        workspace_id=workspace_id, user_id=hugo.id, role=Role.ADMIN, requires_review=False
    )

    first = await request_editor_access(caller=caller_of(ines), services=fakes.services)
    await fakes.team.update_member(
        workspace_id=workspace_id, user_id=camille.id, role=Role.EDITOR, requires_review=False
    )
    second = await request_editor_access(caller=caller_of(ines), services=fakes.services)

    assert (first.admin_name, second.admin_name) == ("Camille Roux", "Hugo Martin")
    assert [job.payload["to"] for job in fakes.auth.jobs.jobs] == [camille.email, hugo.email]


@pytest.mark.parametrize("email", ["camille@maisonlumen.fr", "hugo@maisonlumen.fr"])
async def test_refuses_an_admin_or_an_editor(fakes: FakeTeamServices, email: str) -> None:
    caller = fakes.auth.accounts.users[email]

    with pytest.raises(AccessNotNeededError):
        await request_editor_access(caller=caller_of(caller), services=fakes.services)

    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.attempts.count(AttemptKind.ACCESS_REQUEST_BY_USER) == 0
    assert fakes.auth.unit_of_work.commits == 0


async def test_refuses_a_user_without_a_workspace(fakes: FakeTeamServices) -> None:
    lone = fakes.auth.accounts.add_user(email="lea@maisonlumen.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await request_editor_access(caller=caller_of(lone), services=fakes.services)

    assert fakes.auth.jobs.jobs == []


async def test_waits_a_day_after_three_requests(fakes: FakeTeamServices, ines: FakeUser) -> None:
    for _ in range(REQUESTS_A_DAY):
        await request_editor_access(caller=caller_of(ines), services=fakes.services)

    with pytest.raises(TooManyAttemptsError) as refusal:
        await request_editor_access(caller=caller_of(ines), services=fakes.services)

    assert refusal.value.retry_after == timedelta(days=1)
    assert len(fakes.auth.jobs.jobs) == REQUESTS_A_DAY
    fakes.auth.clock.advance(timedelta(days=1))
    await request_editor_access(caller=caller_of(ines), services=fakes.services)
    assert len(fakes.auth.jobs.jobs) == REQUESTS_A_DAY + 1


async def test_counts_the_requests_of_each_member_apart(
    fakes: FakeTeamServices, camille: FakeUser, ines: FakeUser
) -> None:
    paul = fakes.add_member(
        email="paul@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )
    for _ in range(REQUESTS_A_DAY):
        await request_editor_access(caller=caller_of(ines), services=fakes.services)

    sent = await request_editor_access(caller=caller_of(paul), services=fakes.services)

    assert sent.admin_name == "Camille Roux"


async def test_counts_a_request_that_finds_no_admin(
    fakes: FakeTeamServices, camille: FakeUser, ines: FakeUser
) -> None:
    await fakes.team.update_member(
        workspace_id=workspace_of(camille),
        user_id=camille.id,
        role=Role.EDITOR,
        requires_review=False,
    )

    with pytest.raises(NoAdminError):
        await request_editor_access(caller=caller_of(ines), services=fakes.services)

    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.attempts.count(AttemptKind.ACCESS_REQUEST_BY_USER) == 1
    assert fakes.auth.unit_of_work.commits == 1
