"""Asking an admin for the editor role, from the access denied screen."""

from dataclasses import dataclass

from fanal.application.auth.attempts import AttemptKey, ensure_attempts_allowed, record_attempts
from fanal.application.auth.ports import AccessClaims
from fanal.application.emails.messages import SEND_EMAIL_JOB, access_request_payload
from fanal.application.team.errors import AccessNotNeededError, NoAdminError
from fanal.application.team.members import find_team_member
from fanal.application.team.ports import StoredMember, TeamServices
from fanal.domain.attempts import AttemptKind
from fanal.domain.workspaces import Role


@dataclass(frozen=True)
class SentAccessRequest:
    """Request sent, as "Demande envoyée à Camille Roux" tells it."""

    admin_name: str
    """Name of the admin who receives the request."""


def first_admin(members: list[StoredMember]) -> StoredMember | None:
    """Return the admin who joined the workspace first, among its members in the order they
    joined it, or none when it has no admin left."""
    return next((member for member in members if member.role == Role.ADMIN), None)


async def request_editor_access(
    *, caller: AccessClaims, services: TeamServices
) -> SentAccessRequest:
    """Send the request of a viewer for the editor role to the admin who joined their workspace
    first, by e-mail, and return that admin.

    The e-mail leaves through the queue, in the same transaction. Each member asks a few times a
    day at most: the requests count against their own limit, whether they are sent or not.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        AccessNotNeededError: When the caller is an admin or an editor, who create posts already.
        TooManyAttemptsError: When the caller asked too often lately.
        NoAdminError: When the workspace has no admin left to answer.
    """
    viewer = await find_team_member(caller=caller, services=services)
    if viewer.role != Role.VIEWER:
        raise AccessNotNeededError
    auth = services.auth
    now = auth.clock.now()
    keys = [AttemptKey(AttemptKind.ACCESS_REQUEST_BY_USER, str(viewer.user_id))]
    await ensure_attempts_allowed(log=auth.attempts, keys=keys, now=now, limits=auth.attempt_limits)
    await record_attempts(log=auth.attempts, keys=keys, now=now)

    admin = first_admin(await services.team.list_members(viewer.workspace_id))
    if admin is None:
        await auth.unit_of_work.commit()
        raise NoAdminError
    await auth.jobs.enqueue(
        kind=SEND_EMAIL_JOB,
        payload=access_request_payload(
            to=admin.email,
            recipient_id=admin.user_id,
            admin=admin.name,
            requester=viewer.name,
            requester_id=viewer.user_id,
            requester_email=viewer.email,
            workspace=viewer.workspace_name,
        ),
        run_at=now,
        workspace_id=viewer.workspace_id,
    )
    await auth.unit_of_work.commit()
    return SentAccessRequest(admin_name=admin.name)
