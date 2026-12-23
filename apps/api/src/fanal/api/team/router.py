"""Routes of the team of the workspace: its members, their roles, and the invitations that let
people join it."""

import uuid
from http import HTTPStatus
from typing import Annotated

from fastapi import APIRouter, Path, Response

from fanal.api.auth.cookies import set_refresh_cookie
from fanal.api.auth.dependencies import Caller, ClientIp
from fanal.api.auth.router import SESSION_DESCRIPTION, session_response
from fanal.api.auth.schemas import SessionResponse
from fanal.api.problems import problem_responses
from fanal.api.team.dependencies import Services
from fanal.api.team.schemas import (
    INVITATION_TOKEN_MAX_LENGTH,
    AccessRequestResponse,
    InvitationAcceptRequest,
    InvitationPreviewResponse,
    InvitationRequest,
    InvitationResponse,
    MemberListResponse,
    MemberResponse,
    MemberUpdateRequest,
)
from fanal.application.team.accept_invitation import AcceptanceCommand, accept_invitation
from fanal.application.team.invite_member import InvitationCommand, invite_member
from fanal.application.team.list_members import list_members
from fanal.application.team.ports import MemberChanges, StoredMember
from fanal.application.team.read_invitation import read_invitation
from fanal.application.team.request_editor_access import request_editor_access
from fanal.application.team.update_member import update_member

members_router = APIRouter(prefix="/members", tags=["team"])
invitations_router = APIRouter(prefix="/invitations", tags=["team"])
access_requests_router = APIRouter(prefix="/access-requests", tags=["team"])

SIGNED_IN_DESCRIPTION = (
    "Needs the access token of a session in `Authorization: Bearer`: without a valid one, 401. "
    "The members are those of the workspace of the user: a user of another workspace answers "
    "404."
)
"""What every route of the members asks for, for their descriptions."""

ADMINS_DESCRIPTION = (
    "Admins only: an editor or a viewer gets 403 `role-not-allowed`. The shared demo account gets "
    "403 `demo-account-locked` whatever its role, with the French sentence that the web app shows."
)
"""Who may manage the team, for the descriptions of the routes that do."""

InvitationToken = Annotated[
    str,
    Path(
        min_length=1,
        max_length=INVITATION_TOKEN_MAX_LENGTH,
        description="Token of the link of the invitation e-mail, `?jeton=` of the page.",
    ),
]
"""Token of an invitation, in the path of its routes."""


def member_response(member: StoredMember) -> MemberResponse:
    """Return a member as the routes answer them."""
    return MemberResponse(
        user_id=member.user_id,
        name=member.name,
        email=member.email,
        role=member.role,
        requires_review=member.requires_review,
        joined_at=member.joined_at,
    )


@members_router.get(
    "",
    summary="List the members",
    description=(
        "Returns the team of the workspace, in the order its members joined it, with the role "
        "of each and whether their posts go through a review. Every member reads it, viewers "
        f"included. {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The members of the workspace.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_members(caller: Caller, services: Services) -> MemberListResponse:
    """Return the members of the workspace of the caller."""
    members = await list_members(caller=caller, services=services)
    return MemberListResponse(items=[member_response(member) for member in members])


@members_router.patch(
    "/{user_id}",
    summary="Change the role of a member",
    description=(
        "Changes the role of a member, or whether their posts go through a review. Only an "
        "editor's do: the API keeps `false` for an admin or a viewer. The workspace keeps at "
        "least one admin: demoting the last one answers 409 `last-admin`. "
        f"{ADMINS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The member, changed.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def patch_member(
    user_id: uuid.UUID, body: MemberUpdateRequest, caller: Caller, services: Services
) -> MemberResponse:
    """Change a member of the caller's workspace."""
    changes = MemberChanges(role=body.role, requires_review=body.requires_review)
    member = await update_member(caller=caller, user_id=user_id, changes=changes, services=services)
    return member_response(member)


@invitations_router.post(
    "",
    status_code=HTTPStatus.CREATED,
    summary="Invite a member",
    description=(
        "Invites an address to the workspace with a role, and sends it by e-mail a link valid "
        "for 7 days, which serves once. A new invitation of the address replaces the one still "
        "pending. An account works in one workspace only: the address of a member answers 409 "
        "`already-member`, that of an account of another workspace 409 `member-elsewhere`. "
        f"{ADMINS_DESCRIPTION} {SIGNED_IN_DESCRIPTION}"
    ),
    response_description="The invitation is sent.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_invitation(
    body: InvitationRequest, caller: Caller, services: Services
) -> InvitationResponse:
    """Invite an address to the caller's workspace."""
    command = InvitationCommand(
        email=body.email, role=body.role, requires_review=body.requires_review
    )
    sent = await invite_member(caller=caller, command=command, services=services)
    return InvitationResponse(
        email=sent.email,
        role=sent.role,
        requires_review=sent.requires_review,
        expires_at=sent.expires_at,
    )


@invitations_router.get(
    "/{token}",
    summary="Read an invitation",
    description=(
        "Returns what the page of an invitation shows: the address, the workspace, who sent it, "
        "the role with its review, until when the link works, and whether the address has an "
        "account. Needs no session. An unknown, "
        "accepted or expired invitation answers 404 `invitation-not-found`."
    ),
    response_description="The invitation, which may be accepted.",
    responses=problem_responses(
        HTTPStatus.NOT_FOUND,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def get_invitation(token: InvitationToken, services: Services) -> InvitationPreviewResponse:
    """Return an invitation that may be accepted."""
    preview = await read_invitation(token=token, services=services)
    return InvitationPreviewResponse(
        email=preview.email,
        workspace_name=preview.workspace_name,
        invited_by=preview.invited_by,
        role=preview.role,
        requires_review=preview.requires_review,
        expires_at=preview.expires_at,
        has_account=preview.has_account,
    )


@invitations_router.post(
    "/{token}/accept",
    summary="Accept an invitation",
    description=(
        "An address without an account creates it with a name and a password that follow the "
        "rules of the sign-up; an address with an account gives its password, as a sign-in "
        "does, and must belong to no workspace yet (409 `member-elsewhere`). The person joins "
        "the workspace with the role of the invitation, whose link then serves no more, and a "
        f"session opens there that ends with the browser. {SESSION_DESCRIPTION} An unknown, "
        "accepted or expired invitation answers 404 `invitation-not-found`, a wrong password "
        "401 `invalid-credentials`."
    ),
    response_description="The invitation is accepted and the session open.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.NOT_FOUND,
        HTTPStatus.CONFLICT,
        HTTPStatus.UNPROCESSABLE_CONTENT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_invitation_acceptance(
    token: InvitationToken,
    body: InvitationAcceptRequest,
    response: Response,
    services: Services,
    client_ip: ClientIp,
) -> SessionResponse:
    """Accept an invitation and open a session in its workspace."""
    command = AcceptanceCommand(
        token=token, name=body.name, password=body.password, client_ip=client_ip
    )
    grant = await accept_invitation(command=command, services=services)
    set_refresh_cookie(response, grant)
    return session_response(grant)


@access_requests_router.post(
    "",
    status_code=HTTPStatus.ACCEPTED,
    summary="Ask for the editor role",
    description=(
        "Sends the request of a viewer for the editor role, by e-mail, to the admin who joined "
        "the workspace first, and answers their name. An admin or an editor, who create posts "
        "already, answers 409 `access-not-needed`; a workspace without an admin left, 409 "
        "`no-admin`. A member asks 3 times a day at most: past that, 429 `too-many-attempts` "
        "with `Retry-After`. Needs the access token of a session in `Authorization: Bearer`: "
        "without a valid one, 401."
    ),
    response_description="The request is on its way to the admin.",
    responses=problem_responses(
        HTTPStatus.UNAUTHORIZED,
        HTTPStatus.FORBIDDEN,
        HTTPStatus.CONFLICT,
        HTTPStatus.TOO_MANY_REQUESTS,
        HTTPStatus.SERVICE_UNAVAILABLE,
    ),
)
async def post_access_request(caller: Caller, services: Services) -> AccessRequestResponse:
    """Send the request of the caller for the editor role to an admin of their workspace."""
    sent = await request_editor_access(caller=caller, services=services)
    return AccessRequestResponse(admin_name=sent.admin_name)
