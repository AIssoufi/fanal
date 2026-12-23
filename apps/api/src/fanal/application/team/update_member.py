"""Changing the role of a member, or whether their posts go through a review."""

import uuid

from fanal.application.auth.ports import AccessClaims
from fanal.application.emails.messages import SEND_EMAIL_JOB, role_changed_payload
from fanal.application.team.errors import LastAdminError, MemberNotFoundError
from fanal.application.team.members import find_team_admin
from fanal.application.team.ports import MemberChanges, StoredMember, TeamServices
from fanal.domain.demo import DemoLock
from fanal.domain.workspaces import Role, review_required

MIN_ADMINS = 1
"""Fewest admins of a workspace: someone must keep managing its team and its accounts."""


async def update_member(
    *, caller: AccessClaims, user_id: uuid.UUID, changes: MemberChanges, services: TeamServices
) -> StoredMember:
    """Change the role of a member of the caller's workspace, or their review, and return them.

    Only an editor's posts go through a review: an admin or a viewer keeps none. The workspace
    keeps at least one admin, the caller included when they change their own role. A member
    whose role changes receives an e-mail through the queue, in the same transaction, unless
    they changed it themselves.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        DemoAccountLockedError: When the caller is the shared demo account, whatever its role.
        TeamRoleNotAllowedError: When the caller is not an admin.
        MemberNotFoundError: When the workspace has no member of this id.
        LastAdminError: When the change would leave the workspace without an admin.
    """
    admin = await find_team_admin(caller=caller, lock=DemoLock.MEMBER_CHANGE, services=services)
    workspace_id = admin.workspace_id
    member = await services.team.find_member(workspace_id=workspace_id, user_id=user_id)
    if member is None:
        raise MemberNotFoundError
    role = changes.role or member.role
    asked_review = (
        member.requires_review if changes.requires_review is None else changes.requires_review
    )
    is_leaving_admins = member.role == Role.ADMIN and role != Role.ADMIN
    if is_leaving_admins:
        admins = await services.team.count_admins_for_update(workspace_id)
        if admins <= MIN_ADMINS:
            raise LastAdminError
    await services.team.update_member(
        workspace_id=workspace_id,
        user_id=user_id,
        role=role,
        requires_review=review_required(role=role, requires_review=asked_review),
    )
    is_told_by_email = role != member.role and member.user_id != admin.user_id
    if is_told_by_email:
        await services.auth.jobs.enqueue(
            kind=SEND_EMAIL_JOB,
            payload=role_changed_payload(
                to=member.email,
                recipient_id=member.user_id,
                name=member.name,
                admin=admin.name,
                admin_id=admin.user_id,
                workspace=admin.workspace_name,
                role=role,
            ),
            run_at=services.auth.clock.now(),
            workspace_id=workspace_id,
        )
    await services.auth.unit_of_work.commit()
    changed = await services.team.find_member(workspace_id=workspace_id, user_id=user_id)
    if changed is None:
        raise MemberNotFoundError
    return changed
