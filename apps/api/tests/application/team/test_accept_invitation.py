"""Tests of the acceptance of an invitation, on in-memory doubles."""

from datetime import timedelta

import pytest

from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.errors import (
    EmailTakenError,
    InvalidCredentialsError,
    TooManyAttemptsError,
)
from fanal.application.team.accept_invitation import AcceptanceCommand, accept_invitation
from fanal.application.team.errors import (
    AcceptanceIssue,
    AlreadyMemberError,
    InvalidAcceptanceError,
    InvitationNotFoundError,
    MemberElsewhereError,
)
from fanal.domain.attempts import AttemptKind, attempt_limits
from fanal.domain.users import NAME_MAX_LENGTH
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import HASH_PREFIX, PASSWORD, START, FakeUser
from tests.application.team.fakes import (
    INVITATION_TOKEN,
    LEA_EMAIL,
    FakeInvitation,
    FakeTeamServices,
    workspace_of,
)

pytestmark = pytest.mark.anyio

CLIENT_IP = "203.0.113.7"
"""IP address of the visitor of the tests."""

WRONG_PASSWORD = "Mauvais2026"  # noqa: S105 (password of no account)
"""Password that follows the rules but matches no account."""


def command(*, name: str | None = "  Léa Moreau ", password: str = PASSWORD) -> AcceptanceCommand:
    """Return the form of the page of the invitation of the tests."""
    return AcceptanceCommand(
        token=INVITATION_TOKEN, name=name, password=password, client_ip=CLIENT_IP
    )


@pytest.fixture
def invitation(fakes: FakeTeamServices, camille: FakeUser) -> FakeInvitation:
    """Invitation of Léa to Maison Lumen, as an editor whose posts go through a review."""
    return fakes.invitations.add(workspace_id=workspace_of(camille), invited_by_id=camille.id)


async def test_creates_the_account_of_lea_and_opens_her_session(
    fakes: FakeTeamServices, camille: FakeUser, invitation: FakeInvitation
) -> None:
    grant = await accept_invitation(command=command(), services=fakes.services)

    lea = fakes.auth.accounts.users[LEA_EMAIL]
    assert (lea.name, lea.password_hash) == ("Léa Moreau", HASH_PREFIX + PASSWORD)
    assert lea.workspaces == [(workspace_of(camille), "Maison Lumen", Role.EDITOR)]
    assert (workspace_of(camille), lea.id) in fakes.team.reviews
    assert invitation.accepted_at == START
    assert fakes.invitations.locked == [invitation.token_hash]
    identity = grant.identity
    assert (identity.user_id, identity.workspace_id, identity.role) == (
        lea.id,
        workspace_of(camille),
        Role.EDITOR,
    )
    assert grant.persistent is False
    assert [session.user_id for session in fakes.auth.sessions.valid()] == [lea.id]
    assert fakes.auth.attempts.count(AttemptKind.SIGNUP_BY_IP) == 1
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize(
    ("name", "password", "issues"),
    [
        (None, PASSWORD, [("name", "blank_name")]),
        ("   ", PASSWORD, [("name", "blank_name")]),
        ("L" * (NAME_MAX_LENGTH + 1), PASSWORD, [("name", "string_too_long")]),
        ("Léa Moreau", "lanterne", [("password", "password_rules")]),
        ("", "", [("name", "blank_name"), ("password", "password_rules")]),
    ],
)
async def test_refuses_a_new_account_that_breaks_the_rules(
    fakes: FakeTeamServices,
    invitation: FakeInvitation,
    name: str | None,
    password: str,
    issues: list[tuple[str, str]],
) -> None:
    with pytest.raises(InvalidAcceptanceError) as caught:
        await accept_invitation(
            command=command(name=name, password=password), services=fakes.services
        )

    assert [(issue.field, issue.code) for issue in caught.value.issues] == issues
    assert all(isinstance(issue, AcceptanceIssue) for issue in caught.value.issues)
    assert LEA_EMAIL not in fakes.auth.accounts.users
    assert invitation.accepted_at is None
    assert fakes.auth.unit_of_work.commits == 0


async def test_keeps_a_name_of_the_longest_length(
    fakes: FakeTeamServices, invitation: FakeInvitation
) -> None:
    name = "L" * NAME_MAX_LENGTH

    await accept_invitation(command=command(name=name), services=fakes.services)

    assert fakes.auth.accounts.users[LEA_EMAIL].name == name


async def test_signs_in_an_account_without_a_workspace(
    fakes: FakeTeamServices, camille: FakeUser, invitation: FakeInvitation
) -> None:
    lea = fakes.auth.accounts.add_user(email=LEA_EMAIL, workspace=None)

    grant = await accept_invitation(command=command(name=None), services=fakes.services)

    assert lea.name == "Camille Roux"
    assert lea.workspaces == [(workspace_of(camille), "Maison Lumen", Role.EDITOR)]
    assert grant.identity.user_id == lea.id
    assert invitation.accepted_at == START
    assert fakes.auth.attempts.count(AttemptKind.SIGNUP_BY_IP) == 0


async def test_refuses_a_wrong_password_and_counts_it(
    fakes: FakeTeamServices, invitation: FakeInvitation
) -> None:
    lea = fakes.auth.accounts.add_user(email=LEA_EMAIL, workspace=None)

    with pytest.raises(InvalidCredentialsError):
        await accept_invitation(command=command(password=WRONG_PASSWORD), services=fakes.services)

    assert lea.workspaces == []
    assert invitation.accepted_at is None
    assert fakes.auth.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 1
    assert fakes.auth.attempts.count(AttemptKind.LOGIN_FAILURE_BY_IP) == 1
    assert fakes.auth.unit_of_work.commits == 1


async def test_refuses_an_account_without_a_password(
    fakes: FakeTeamServices, invitation: FakeInvitation
) -> None:
    fakes.auth.accounts.add_user(email=LEA_EMAIL, password_hash=None, workspace=None)

    with pytest.raises(InvalidCredentialsError):
        await accept_invitation(command=command(), services=fakes.services)
    assert invitation.accepted_at is None


async def test_refuses_an_account_that_failed_too_often(
    fakes: FakeTeamServices, invitation: FakeInvitation
) -> None:
    fakes.auth.accounts.add_user(email=LEA_EMAIL, workspace=None)
    for _ in range(10):
        with pytest.raises((InvalidCredentialsError, TooManyAttemptsError)):
            await accept_invitation(
                command=command(password=WRONG_PASSWORD), services=fakes.services
            )

    with pytest.raises(TooManyAttemptsError):
        await accept_invitation(command=command(), services=fakes.services)
    assert invitation.accepted_at is None


async def test_refuses_an_account_of_another_workspace(
    fakes: FakeTeamServices, invitation: FakeInvitation
) -> None:
    lea = fakes.auth.accounts.add_user(email=LEA_EMAIL, workspace="Atelier Nord")

    with pytest.raises(MemberElsewhereError):
        await accept_invitation(command=command(), services=fakes.services)
    assert [name for _id, name, _role in lea.workspaces] == ["Atelier Nord"]
    assert invitation.accepted_at is None


async def test_refuses_a_member_of_the_workspace(
    fakes: FakeTeamServices, camille: FakeUser, invitation: FakeInvitation
) -> None:
    fakes.add_member(email=LEA_EMAIL, workspace_id=workspace_of(camille), role=Role.VIEWER)

    with pytest.raises(AlreadyMemberError):
        await accept_invitation(command=command(), services=fakes.services)
    assert invitation.accepted_at is None


async def test_serves_once(fakes: FakeTeamServices, invitation: FakeInvitation) -> None:
    await accept_invitation(command=command(), services=fakes.services)

    with pytest.raises(InvitationNotFoundError):
        await accept_invitation(command=command(), services=fakes.services)


async def test_refuses_an_expired_invitation(
    fakes: FakeTeamServices, invitation: FakeInvitation
) -> None:
    fakes.auth.clock.advance(timedelta(days=7))

    with pytest.raises(InvitationNotFoundError):
        await accept_invitation(command=command(), services=fakes.services)
    assert LEA_EMAIL not in fakes.auth.accounts.users


async def test_refuses_an_unknown_invitation(fakes: FakeTeamServices) -> None:
    with pytest.raises(InvitationNotFoundError):
        await accept_invitation(command=command(), services=fakes.services)


async def test_tells_an_address_that_got_an_account_meanwhile(
    fakes: FakeTeamServices, invitation: FakeInvitation, monkeypatch: pytest.MonkeyPatch
) -> None:
    accounts = fakes.auth.accounts
    original = accounts.find_user_by_email

    async def no_account_yet(email: str):  # type: ignore[no-untyped-def]
        """Find no account, as before another request created it."""
        return None

    monkeypatch.setattr(accounts, "find_user_by_email", no_account_yet)
    accounts.add_user(email=LEA_EMAIL, workspace=None)

    with pytest.raises(EmailTakenError):
        await accept_invitation(command=command(), services=fakes.services)
    monkeypatch.setattr(accounts, "find_user_by_email", original)
    assert invitation.accepted_at is None


@pytest.mark.parametrize("signups_per_hour", [1, 5, 8])
async def test_refuses_a_new_account_once_the_ip_used_its_sign_ups(
    fakes: FakeTeamServices, invitation: FakeInvitation, signups_per_hour: int
) -> None:
    fakes.auth.attempt_limits = attempt_limits(signups_per_hour=signups_per_hour)
    for _ in range(signups_per_hour):
        await fakes.auth.attempts.record(
            kind=AttemptKind.SIGNUP_BY_IP, key_hash=hash_attempt_key(CLIENT_IP), now=START
        )

    with pytest.raises(TooManyAttemptsError):
        await accept_invitation(command=command(), services=fakes.services)

    assert LEA_EMAIL not in fakes.auth.accounts.users
    assert invitation.accepted_at is None


async def test_accepts_once_the_limit_of_the_settings_leaves_room(
    fakes: FakeTeamServices, invitation: FakeInvitation
) -> None:
    fakes.auth.attempt_limits = attempt_limits(signups_per_hour=6)
    for _ in range(5):
        await fakes.auth.attempts.record(
            kind=AttemptKind.SIGNUP_BY_IP, key_hash=hash_attempt_key(CLIENT_IP), now=START
        )

    await accept_invitation(command=command(), services=fakes.services)

    assert LEA_EMAIL in fakes.auth.accounts.users
    assert invitation.accepted_at == START
