"""Tests of the change of a member, on in-memory doubles."""

import uuid

import pytest

from fanal.application.auth.errors import DemoAccountLockedError
from fanal.application.emails.messages import SEND_EMAIL_JOB
from fanal.application.team.errors import (
    LastAdminError,
    MemberNotFoundError,
    TeamRoleNotAllowedError,
)
from fanal.application.team.ports import MemberChanges
from fanal.application.team.update_member import update_member
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DemoLock
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, FakeUser
from tests.application.team.fakes import FakeTeamServices, caller_of, workspace_of

pytestmark = pytest.mark.anyio


async def test_lifts_the_review_of_an_editor(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser
) -> None:
    member = await update_member(
        caller=caller_of(camille),
        user_id=hugo.id,
        changes=MemberChanges(requires_review=False),
        services=fakes.services,
    )

    assert (member.role, member.requires_review) == (Role.EDITOR, False)
    assert (workspace_of(camille), hugo.id) not in fakes.team.reviews
    assert fakes.auth.unit_of_work.commits == 1
    assert fakes.team.admin_locks == 0
    assert fakes.auth.jobs.jobs == []


@pytest.mark.parametrize(
    ("role", "requires_review"), [(Role.VIEWER, None), (Role.ADMIN, None), (Role.EDITOR, False)]
)
async def test_tells_a_member_whose_role_changes_by_email(
    fakes: FakeTeamServices,
    camille: FakeUser,
    hugo: FakeUser,
    role: Role,
    requires_review: bool | None,
) -> None:
    paul = fakes.add_member(
        email="paul@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=Role.VIEWER if role == Role.EDITOR else Role.EDITOR,
        name="Paul Girard",
    )

    await update_member(
        caller=caller_of(camille),
        user_id=paul.id,
        changes=MemberChanges(role=role, requires_review=requires_review),
        services=fakes.services,
    )

    [job] = fakes.auth.jobs.jobs
    assert (job.kind, job.run_at, job.workspace_id) == (
        SEND_EMAIL_JOB,
        START,
        workspace_of(camille),
    )
    assert job.payload == {
        "template": "role_changed",
        "to": "paul@maisonlumen.fr",
        "recipient_id": str(paul.id),
        "name": "Paul Girard",
        "admin": "Camille Roux",
        "person_id": str(camille.id),
        "workspace": "Maison Lumen",
        "role": role.value,
    }
    assert fakes.auth.unit_of_work.commits == 1


async def test_keeps_the_review_when_only_the_role_changes(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser
) -> None:
    paul = fakes.add_member(
        email="paul@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.VIEWER
    )
    await update_member(
        caller=caller_of(camille),
        user_id=paul.id,
        changes=MemberChanges(requires_review=True),
        services=fakes.services,
    )

    member = await update_member(
        caller=caller_of(camille),
        user_id=hugo.id,
        changes=MemberChanges(role=Role.EDITOR),
        services=fakes.services,
    )

    assert (member.role, member.requires_review) == (Role.EDITOR, True)
    assert fakes.auth.jobs.jobs == []


@pytest.mark.parametrize("role", [Role.ADMIN, Role.VIEWER])
async def test_drops_the_review_of_a_role_without_one(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser, role: Role
) -> None:
    member = await update_member(
        caller=caller_of(camille),
        user_id=hugo.id,
        changes=MemberChanges(role=role, requires_review=True),
        services=fakes.services,
    )

    assert (member.role, member.requires_review) == (role, False)


async def test_changes_nothing_without_changes(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser
) -> None:
    member = await update_member(
        caller=caller_of(camille),
        user_id=hugo.id,
        changes=MemberChanges(),
        services=fakes.services,
    )

    assert (member.role, member.requires_review) == (Role.EDITOR, True)
    assert fakes.auth.jobs.jobs == []


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_refuses_a_caller_who_is_not_admin(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser, role: Role
) -> None:
    caller = fakes.add_member(
        email="paul@maisonlumen.fr", workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(TeamRoleNotAllowedError):
        await update_member(
            caller=caller_of(caller),
            user_id=hugo.id,
            changes=MemberChanges(role=Role.ADMIN),
            services=fakes.services,
        )
    assert fakes.auth.unit_of_work.commits == 0


async def test_refuses_an_unknown_member_or_one_of_another_workspace(
    fakes: FakeTeamServices, camille: FakeUser
) -> None:
    other = fakes.auth.accounts.add_user(email="nina@atelier-nord.fr", workspace="Atelier Nord")

    for user_id in (uuid.uuid4(), other.id):
        with pytest.raises(MemberNotFoundError):
            await update_member(
                caller=caller_of(camille),
                user_id=user_id,
                changes=MemberChanges(role=Role.VIEWER),
                services=fakes.services,
            )
    assert other.workspaces[0][2] == Role.ADMIN


async def test_keeps_the_last_admin(fakes: FakeTeamServices, camille: FakeUser) -> None:
    with pytest.raises(LastAdminError):
        await update_member(
            caller=caller_of(camille),
            user_id=camille.id,
            changes=MemberChanges(role=Role.EDITOR),
            services=fakes.services,
        )

    assert camille.workspaces[0][2] == Role.ADMIN
    assert fakes.team.admin_locks == 1
    assert fakes.auth.unit_of_work.commits == 0
    assert fakes.auth.jobs.jobs == []


async def test_lets_an_admin_step_down_when_another_one_stays(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser
) -> None:
    await update_member(
        caller=caller_of(camille),
        user_id=hugo.id,
        changes=MemberChanges(role=Role.ADMIN),
        services=fakes.services,
    )

    member = await update_member(
        caller=caller_of(camille),
        user_id=camille.id,
        changes=MemberChanges(role=Role.EDITOR),
        services=fakes.services,
    )

    assert (member.role, member.requires_review) == (Role.EDITOR, False)
    assert fakes.team.admin_locks == 1
    [job] = fakes.auth.jobs.jobs
    assert job.payload["to"] == hugo.email


@pytest.mark.parametrize("role", list(Role))
@pytest.mark.parametrize(
    "changes", [MemberChanges(role=Role.VIEWER), MemberChanges(requires_review=False)]
)
async def test_refuses_the_shared_demo_account_whatever_its_role(
    fakes: FakeTeamServices, camille: FakeUser, hugo: FakeUser, role: Role, changes: MemberChanges
) -> None:
    visitor = fakes.add_member(
        email=DEMO_VISITOR_EMAIL, workspace_id=workspace_of(camille), role=role
    )

    for user_id in (hugo.id, visitor.id, uuid.uuid4()):
        with pytest.raises(DemoAccountLockedError, match=DemoLock.MEMBER_CHANGE):
            await update_member(
                caller=caller_of(visitor),
                user_id=user_id,
                changes=changes,
                services=fakes.services,
            )
    assert (hugo.workspaces[0][2], hugo.requires_review) == (Role.EDITOR, True)
    assert visitor.workspaces[0][2] == role
    assert fakes.auth.jobs.jobs == []
    assert fakes.auth.unit_of_work.commits == 0
