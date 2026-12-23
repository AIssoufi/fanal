"""Tests of the deletion of the account of the signed-in user, on in-memory doubles: the proof, the
refusals, and what leaves. `tests/api/profile/test_deletion_database.py` runs it on Postgres."""

import uuid
from datetime import timedelta

import pytest

from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.errors import (
    DeletionPasswordError,
    DeletionProofExpiredError,
    DeletionProofMissingError,
    DemoAccountDeletionError,
    InvalidAccessTokenError,
    NoWorkspaceError,
    TooManyAttemptsError,
)
from fanal.application.auth.ports import AccessClaims
from fanal.application.emails.messages import SEND_EMAIL_JOB, password_reset_payload
from fanal.application.profile.delete_account import (
    AccountDeletion,
    delete_account,
    read_deletion,
)
from fanal.application.team.errors import LastAdminError
from fanal.domain.attempts import AttemptKind
from fanal.domain.oauth import DELETION_PROOF_LIFETIME
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import PASSWORD, START, FakeServices, FakeUser
from tests.application.profile.fakes import (
    InMemoryDepartures,
    add_colleague,
    deletion_services_of,
)

pytestmark = pytest.mark.anyio

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

WRONG_PASSWORD = "Wrong2026"  # noqa: S105 (password of the tests)
"""A password that follows the rules but is not the one of the account."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (proof of the tests)
"""Token of the proof from Google of the tests."""

IP = "203.0.113.7"
"""IP address of the caller of the tests (documentation range)."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, without any account."""
    return FakeServices()


@pytest.fixture
def user(fakes: FakeServices) -> FakeUser:
    """Account of Camille Roux, the admin of Maison Lumen and its only member."""
    return fakes.accounts.add_user(email=EMAIL)


@pytest.fixture
def departures(fakes: FakeServices) -> InMemoryDepartures:
    """What the deletions of the test remove."""
    return InMemoryDepartures(accounts=fakes.accounts)


def caller_of(user: FakeUser) -> AccessClaims:
    """Return what the access token of a session of a user tells."""
    return AccessClaims(user_id=user.id, session_id=uuid.uuid4())


async def delete(
    *,
    user: FakeUser,
    fakes: FakeServices,
    departures: InMemoryDepartures,
    password: str | None = PASSWORD,
    proof: str | None = None,
) -> None:
    """Delete the account of a user, with their password by default."""
    await delete_account(
        caller=caller_of(user),
        command=AccountDeletion(password=password, proof=proof, client_ip=IP),
        services=deletion_services_of(fakes=fakes, departures=departures),
    )


def assert_nothing_is_deleted(user: FakeUser, *, departures: InMemoryDepartures) -> None:
    """Check that the account and its workspace are still there."""
    assert departures.accounts.by_id(user.id) is user
    assert departures.deleted_workspaces == []


async def test_deletes_the_account_and_the_workspace_of_a_member_alone_in_it(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    [(workspace_id, _, _)] = user.workspaces
    departures.file_keys[workspace_id] = ["maison/lampe.jpg", "maison/film.mp4"]

    await delete(user=user, fakes=fakes, departures=departures)

    assert fakes.accounts.users == {}
    assert departures.deleted_workspaces == [workspace_id]
    assert fakes.unit_of_work.commits == 1
    assert fakes.jobs.jobs, "the files are deleted by the queue"
    assert {job.workspace_id for job in fakes.jobs.jobs} == {None}, "a job outlives the workspace"
    assert all(
        job.payload["keys"] == ["maison/lampe.jpg", "maison/film.mp4"] for job in fakes.jobs.jobs
    )


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_deletes_a_workspace_whose_only_member_is_no_admin(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures, role: Role
) -> None:
    [(workspace_id, name, _)] = user.workspaces
    user.workspaces = [(workspace_id, name, role)]

    await delete(user=user, fakes=fakes, departures=departures)

    assert departures.deleted_workspaces == [workspace_id]


@pytest.mark.parametrize(
    ("role", "other_role"),
    [(Role.ADMIN, Role.ADMIN), (Role.EDITOR, Role.ADMIN), (Role.VIEWER, Role.EDITOR)],
)
async def test_keeps_a_workspace_that_has_other_members(
    user: FakeUser,
    fakes: FakeServices,
    departures: InMemoryDepartures,
    role: Role,
    other_role: Role,
) -> None:
    [(workspace_id, name, _)] = user.workspaces
    user.workspaces = [(workspace_id, name, role)]
    departures.file_keys[workspace_id] = ["maison/lampe.jpg"]
    colleague = add_colleague(fakes, of=user, email="hugo@maisonlumen.fr", role=other_role)

    await delete(user=user, fakes=fakes, departures=departures)

    assert list(fakes.accounts.users.values()) == [colleague]
    assert departures.deleted_workspaces == []
    assert fakes.jobs.jobs == []


async def test_deletes_an_account_without_any_workspace(
    fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    user = fakes.accounts.add_user(email=EMAIL, workspace=None)

    await delete(user=user, fakes=fakes, departures=departures)

    assert fakes.accounts.users == {}


async def test_drops_the_waiting_e_mails_of_the_account(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    payload = password_reset_payload(
        to=EMAIL, recipient_id=user.id, name="Camille Roux", token=TOKEN
    )
    await fakes.jobs.enqueue(kind=SEND_EMAIL_JOB, payload=payload, run_at=START)

    await delete(user=user, fakes=fakes, departures=departures)

    assert fakes.jobs.jobs == []


async def test_forgets_the_attempts_of_the_account(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    kept = (AttemptKind.LOGIN_FAILURE_BY_EMAIL, hash_attempt_key("hugo@maisonlumen.fr"), START)
    fakes.attempts.attempts = [
        (AttemptKind.LOGIN_FAILURE_BY_EMAIL, hash_attempt_key(EMAIL), START),
        (AttemptKind.PASSWORD_RESET_BY_EMAIL, hash_attempt_key(EMAIL), START),
        (AttemptKind.ACCESS_REQUEST_BY_USER, hash_attempt_key(str(user.id)), START),
        kept,
    ]

    await delete(user=user, fakes=fakes, departures=departures)

    assert fakes.attempts.attempts == [kept]


async def test_refuses_a_wrong_password_and_counts_it(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    with pytest.raises(DeletionPasswordError):
        await delete(user=user, fakes=fakes, departures=departures, password=WRONG_PASSWORD)

    assert_nothing_is_deleted(user, departures=departures)
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 1
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_IP) == 1
    assert fakes.unit_of_work.commits == 1, "the failure counts"


async def test_refuses_even_the_right_password_after_too_many_failures(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    for _ in range(5):
        with pytest.raises(DeletionPasswordError):
            await delete(user=user, fakes=fakes, departures=departures, password=WRONG_PASSWORD)

    with pytest.raises(TooManyAttemptsError) as refusal:
        await delete(user=user, fakes=fakes, departures=departures)

    assert refusal.value.retry_after == timedelta(minutes=15)
    assert_nothing_is_deleted(user, departures=departures)


@pytest.mark.parametrize("has_password", [True, False])
async def test_accepts_the_proof_from_google(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures, has_password: bool
) -> None:
    user.password_hash = user.password_hash if has_password else None
    fakes.deletion_proofs.add_proof(
        user_id=user.id, token=TOKEN, expires_at=START + DELETION_PROOF_LIFETIME
    )

    await delete(user=user, fakes=fakes, departures=departures, password=None, proof=TOKEN)

    assert fakes.accounts.users == {}
    assert fakes.deletion_proofs.proofs == {}


async def test_checks_the_password_given_rather_than_the_proof(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    fakes.deletion_proofs.add_proof(
        user_id=user.id, token=TOKEN, expires_at=START + DELETION_PROOF_LIFETIME
    )

    with pytest.raises(DeletionPasswordError):
        await delete(
            user=user, fakes=fakes, departures=departures, password=WRONG_PASSWORD, proof=TOKEN
        )

    assert_nothing_is_deleted(user, departures=departures)


@pytest.mark.parametrize("proof", [None, "", "another-token"])
async def test_refuses_without_a_password_nor_a_known_proof(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures, proof: str | None
) -> None:
    with pytest.raises(DeletionProofMissingError):
        await delete(user=user, fakes=fakes, departures=departures, password=None, proof=proof)

    assert_nothing_is_deleted(user, departures=departures)


async def test_refuses_a_password_for_an_account_that_has_none(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    user.password_hash = None

    with pytest.raises(DeletionProofMissingError):
        await delete(user=user, fakes=fakes, departures=departures)

    assert_nothing_is_deleted(user, departures=departures)


async def test_refuses_the_proof_of_someone_else(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    jade = fakes.accounts.add_user(email="jade.morel@example.com", workspace="Atelier Morel")
    fakes.deletion_proofs.add_proof(
        user_id=jade.id, token=TOKEN, expires_at=START + DELETION_PROOF_LIFETIME
    )

    with pytest.raises(DeletionProofMissingError):
        await delete(user=user, fakes=fakes, departures=departures, password=None, proof=TOKEN)

    assert_nothing_is_deleted(user, departures=departures)
    assert fakes.deletion_proofs.proofs, "the proof of the other user still serves them"


@pytest.mark.parametrize(
    ("age", "is_accepted"),
    [
        (DELETION_PROOF_LIFETIME - timedelta(seconds=1), True),
        (DELETION_PROOF_LIFETIME, False),
        (timedelta(days=1), False),
    ],
)
async def test_refuses_a_proof_older_than_five_minutes(
    user: FakeUser,
    fakes: FakeServices,
    departures: InMemoryDepartures,
    age: timedelta,
    is_accepted: bool,
) -> None:
    fakes.deletion_proofs.add_proof(
        user_id=user.id, token=TOKEN, expires_at=START + DELETION_PROOF_LIFETIME
    )
    fakes.clock.advance(age)

    if is_accepted:
        await delete(user=user, fakes=fakes, departures=departures, password=None, proof=TOKEN)
        assert fakes.accounts.users == {}
        return
    with pytest.raises(DeletionProofExpiredError):
        await delete(user=user, fakes=fakes, departures=departures, password=None, proof=TOKEN)
    assert_nothing_is_deleted(user, departures=departures)
    assert fakes.deletion_proofs.proofs == {}
    assert fakes.unit_of_work.commits == 1, "an expired proof is forgotten"


async def test_refuses_the_only_admin_of_a_workspace_with_other_members(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    add_colleague(fakes, of=user, email="hugo@maisonlumen.fr")
    fakes.deletion_proofs.add_proof(
        user_id=user.id, token=TOKEN, expires_at=START + DELETION_PROOF_LIFETIME
    )

    with pytest.raises(LastAdminError):
        await delete(user=user, fakes=fakes, departures=departures, password=None, proof=TOKEN)

    assert_nothing_is_deleted(user, departures=departures)
    assert fakes.deletion_proofs.proofs == {}, "the proof served once"
    assert fakes.unit_of_work.commits == 1


async def test_deletes_nothing_when_someone_joins_the_workspace_meanwhile(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    departures.joining.append(fakes.accounts.add_user(email="lea@maisonlumen.fr", workspace=None))

    with pytest.raises(LastAdminError):
        await delete(user=user, fakes=fakes, departures=departures)

    assert_nothing_is_deleted(user, departures=departures)
    assert fakes.unit_of_work.commits == 0, "the transaction is rolled back"


async def test_refuses_the_shared_demo_account(
    fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    visitor = fakes.accounts.add_demo_visitor()
    fakes.deletion_proofs.add_proof(
        user_id=visitor.id, token=TOKEN, expires_at=START + DELETION_PROOF_LIFETIME
    )

    with pytest.raises(DemoAccountDeletionError) as refusal:
        await delete(user=visitor, fakes=fakes, departures=departures, proof=TOKEN)

    assert str(refusal.value) == (
        "Compte de démonstration partagé\u00a0: il ne se supprime pas. Rien n’est supprimé."
    )
    assert_nothing_is_deleted(visitor, departures=departures)
    assert fakes.unit_of_work.commits == 0


async def test_refuses_an_account_deleted_already(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    await delete(user=user, fakes=fakes, departures=departures)

    with pytest.raises(InvalidAccessTokenError):
        await delete(user=user, fakes=fakes, departures=departures)


async def test_refuses_an_account_that_another_request_deletes_meanwhile(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    departures.is_deleted_meanwhile = True

    with pytest.raises(InvalidAccessTokenError):
        await delete(user=user, fakes=fakes, departures=departures)

    assert fakes.unit_of_work.commits == 0


async def test_reads_the_place_of_a_member_alone_in_their_workspace(
    user: FakeUser, fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    place = await read_deletion(
        caller=caller_of(user), services=deletion_services_of(fakes=fakes, departures=departures)
    )

    assert place.workspace_name == "Maison Lumen"
    assert place.other_members == 0
    assert place.is_alone
    assert not place.is_only_admin


@pytest.mark.parametrize(
    ("role", "other_role", "is_only_admin"),
    [
        (Role.ADMIN, Role.EDITOR, True),
        (Role.ADMIN, Role.VIEWER, True),
        (Role.ADMIN, Role.ADMIN, False),
        (Role.EDITOR, Role.ADMIN, False),
        (Role.VIEWER, Role.EDITOR, False),
    ],
)
async def test_tells_the_only_admin_to_hand_the_role_over(
    user: FakeUser,
    fakes: FakeServices,
    departures: InMemoryDepartures,
    role: Role,
    other_role: Role,
    is_only_admin: bool,
) -> None:
    [(workspace_id, name, _)] = user.workspaces
    user.workspaces = [(workspace_id, name, role)]
    add_colleague(fakes, of=user, email="hugo@maisonlumen.fr", role=other_role)

    place = await read_deletion(
        caller=caller_of(user), services=deletion_services_of(fakes=fakes, departures=departures)
    )

    assert place.other_members == 1
    assert place.is_only_admin is is_only_admin


async def test_reads_no_place_without_a_workspace(
    fakes: FakeServices, departures: InMemoryDepartures
) -> None:
    user = fakes.accounts.add_user(email=EMAIL, workspace=None)

    with pytest.raises(NoWorkspaceError):
        await read_deletion(
            caller=caller_of(user),
            services=deletion_services_of(fakes=fakes, departures=departures),
        )
