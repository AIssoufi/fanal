"""Tests of what becomes of the e-mails of the queue once a person deletes their account."""

import uuid
from collections.abc import Collection

import pytest

from fanal.application.emails.former_members import (
    LeavingPerson,
    drop_deleted_accounts,
    settle_email_of_leaver,
    settle_emails_of_leaver,
)
from fanal.application.emails.messages import (
    SEND_EMAIL_JOB,
    access_request_payload,
    changes_requested_payload,
    invitation_payload,
    password_reset_payload,
    post_approved_payload,
    publish_failed_payload,
    role_changed_payload,
)
from fanal.application.jobs.ports import JobPayload
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import START, InMemoryJobs, InMemoryWaitingEmails

pytestmark = pytest.mark.anyio

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the links of the tests."""

CAMILLE = LeavingPerson(id=uuid.uuid4(), email="camille@maisonlumen.fr", name="Camille Roux")
"""Admin who deletes their account."""

HUGO_ID = uuid.uuid4()
"""Account of Hugo Martin, who stays."""

POST_ID = uuid.uuid4()
"""Post of the e-mails."""

TO_CAMILLE: dict[str, JobPayload] = {
    "password reset": password_reset_payload(
        to=CAMILLE.email, recipient_id=CAMILLE.id, name=CAMILLE.name, token=TOKEN
    ),
    "failed post": publish_failed_payload(
        to=CAMILLE.email,
        recipient_id=CAMILLE.id,
        name=CAMILLE.name,
        workspace="Maison Lumen",
        post_id=POST_ID,
        post_name="Nouvelles suspensions",
        networks=[Network.X],
    ),
    "request of the editor role": access_request_payload(
        to=CAMILLE.email,
        recipient_id=CAMILLE.id,
        admin=CAMILLE.name,
        requester="Paul Garnier",
        requester_id=uuid.uuid4(),
        requester_email="paul@maisonlumen.fr",
        workspace="Maison Lumen",
    ),
    "invitation to another workspace": invitation_payload(
        to=CAMILLE.email,
        inviter="Jade Morel",
        inviter_id=uuid.uuid4(),
        workspace="Atelier Morel",
        role=Role.EDITOR,
        token=TOKEN,
    ),
}
"""E-mails sent to Camille."""

REQUEST_OF_CAMILLE = access_request_payload(
    to="hugo@maisonlumen.fr",
    recipient_id=HUGO_ID,
    admin="Hugo Martin",
    requester=CAMILLE.name,
    requester_id=CAMILLE.id,
    requester_email=CAMILLE.email,
    workspace="Maison Lumen",
)
"""Request of the editor role that Camille sent to Hugo."""

APPROVED_BY_CAMILLE = post_approved_payload(
    to="hugo@maisonlumen.fr",
    recipient_id=HUGO_ID,
    name="Hugo Martin",
    reviewer=CAMILLE.name,
    reviewer_id=CAMILLE.id,
    workspace="Maison Lumen",
    post_id=POST_ID,
    post_name="Nouvelles suspensions",
)
"""E-mail to Hugo, whose post Camille approved."""

NAMING_CAMILLE: dict[str, tuple[JobPayload, str]] = {
    "invitation": (
        invitation_payload(
            to="lea@maisonlumen.fr",
            inviter=CAMILLE.name,
            inviter_id=CAMILLE.id,
            workspace="Maison Lumen",
            role=Role.EDITOR,
            token=TOKEN,
        ),
        "inviter",
    ),
    "changed role": (
        role_changed_payload(
            to="hugo@maisonlumen.fr",
            recipient_id=HUGO_ID,
            name="Hugo Martin",
            admin=CAMILLE.name,
            admin_id=CAMILLE.id,
            workspace="Maison Lumen",
            role=Role.ADMIN,
        ),
        "admin",
    ),
    "approved post": (APPROVED_BY_CAMILLE, "reviewer"),
    "changes requested": (
        changes_requested_payload(
            to="hugo@maisonlumen.fr",
            recipient_id=HUGO_ID,
            name="Hugo Martin",
            reviewer=CAMILLE.name,
            reviewer_id=CAMILLE.id,
            workspace="Maison Lumen",
            post_id=POST_ID,
            post_name="Nouvelles suspensions",
            comment="Peux-tu préciser les horaires ?",
        ),
        "reviewer",
    ),
}
"""E-mails to other people that name Camille, with the member that holds the name."""


def before_ids(payload: JobPayload) -> JobPayload:
    """Return a payload as it was queued before it held the ids of the accounts."""
    return {
        key: value for key, value in payload.items() if key not in {"recipient_id", "person_id"}
    }


@pytest.mark.parametrize("payload", TO_CAMILLE.values(), ids=TO_CAMILLE.keys())
def test_sends_nothing_to_a_deleted_account(payload: JobPayload) -> None:
    assert settle_email_of_leaver(payload=payload, person=CAMILLE) is None
    assert settle_email_of_leaver(payload=before_ids(payload), person=CAMILLE) is None


def test_sends_nothing_to_the_former_address_of_a_deleted_account() -> None:
    payload = {**TO_CAMILLE["password reset"], "to": "camille.roux@maisonlumen.fr"}

    assert settle_email_of_leaver(payload=payload, person=CAMILLE) is None


@pytest.mark.parametrize(
    ("payload", "name_key"), NAMING_CAMILLE.values(), ids=NAMING_CAMILLE.keys()
)
def test_takes_the_name_out_of_the_other_e_mails(payload: JobPayload, name_key: str) -> None:
    expected = {**payload, name_key: None}
    del expected["person_id"]

    assert settle_email_of_leaver(payload=payload, person=CAMILLE) == expected
    assert settle_email_of_leaver(payload=before_ids(payload), person=CAMILLE) == before_ids(
        expected
    )


def test_drops_the_request_of_the_editor_role_of_a_deleted_account() -> None:
    assert settle_email_of_leaver(payload=REQUEST_OF_CAMILLE, person=CAMILLE) is None
    assert settle_email_of_leaver(payload=before_ids(REQUEST_OF_CAMILLE), person=CAMILLE) is None


@pytest.mark.parametrize(
    "payload",
    [
        {**APPROVED_BY_CAMILLE, "person_id": str(uuid.uuid4())},
        {**APPROVED_BY_CAMILLE, "reviewer": None, "person_id": None},
        {**before_ids(APPROVED_BY_CAMILLE), "reviewer": "Hugo Martin"},
        {**before_ids(REQUEST_OF_CAMILLE), "requester_email": "ines@maisonlumen.fr"},
        {**before_ids(REQUEST_OF_CAMILLE), "admin": CAMILLE.name, "requester_email": "i@m.fr"},
        {"template": "unknown"},
        {"template": ["post_approved"], "reviewer": CAMILLE.name},
        {},
    ],
    ids=[
        "namesake",
        "former member already",
        "other reviewer",
        "other requester",
        "admin of the same name",
        "unknown template",
        "unreadable template",
        "empty",
    ],
)
def test_leaves_the_e_mails_about_other_people(payload: JobPayload) -> None:
    assert settle_email_of_leaver(payload=payload, person=CAMILLE) == payload


async def test_settles_every_e_mail_of_the_queue() -> None:
    jobs = InMemoryJobs()
    workspace_id = uuid.uuid4()
    about_others = {**APPROVED_BY_CAMILLE, "person_id": str(uuid.uuid4()), "reviewer": "Jade"}
    for payload in (TO_CAMILLE["failed post"], APPROVED_BY_CAMILLE, about_others):
        await jobs.enqueue(
            kind=SEND_EMAIL_JOB, payload=payload, run_at=START, workspace_id=workspace_id
        )
    await jobs.enqueue(
        kind=SEND_EMAIL_JOB, payload=TO_CAMILLE["password reset"], run_at=START, workspace_id=None
    )

    await settle_emails_of_leaver(
        person=CAMILLE, workspace_ids=[workspace_id], emails=InMemoryWaitingEmails(jobs)
    )

    approved, others = [job.payload for job in jobs.jobs]
    assert approved["reviewer"] is None
    assert others == about_others


class StubEmailAccounts:
    """Accounts that still exist, and what the check asked about."""

    def __init__(self, *existing: uuid.UUID) -> None:
        self.existing = set(existing)
        self.asked: list[set[uuid.UUID]] = []

    async def hold_existing(self, user_ids: Collection[uuid.UUID]) -> set[uuid.UUID]:
        self.asked.append(set(user_ids))
        return self.existing & set(user_ids)


async def test_leaves_an_e_mail_whose_accounts_exist() -> None:
    accounts = StubEmailAccounts(HUGO_ID, CAMILLE.id)

    checked = await drop_deleted_accounts(payload=APPROVED_BY_CAMILLE, accounts=accounts)

    assert checked == APPROVED_BY_CAMILLE
    assert accounts.asked == [{HUGO_ID, CAMILLE.id}]


async def test_drops_an_e_mail_whose_recipient_is_gone() -> None:
    accounts = StubEmailAccounts(CAMILLE.id)

    assert await drop_deleted_accounts(payload=APPROVED_BY_CAMILLE, accounts=accounts) is None


async def test_takes_out_the_name_of_a_person_who_is_gone() -> None:
    accounts = StubEmailAccounts(HUGO_ID)

    checked = await drop_deleted_accounts(payload=APPROVED_BY_CAMILLE, accounts=accounts)

    assert checked is not None
    assert (checked["reviewer"], checked["name"]) == (None, "Hugo Martin")
    assert await drop_deleted_accounts(payload=REQUEST_OF_CAMILLE, accounts=accounts) is None


@pytest.mark.parametrize(
    "payload",
    [
        before_ids(APPROVED_BY_CAMILLE),
        {**before_ids(APPROVED_BY_CAMILLE), "recipient_id": "not an id", "person_id": 12},
        {},
    ],
    ids=["queued before the ids", "unreadable ids", "empty"],
)
async def test_asks_nothing_about_an_e_mail_without_ids(payload: JobPayload) -> None:
    accounts = StubEmailAccounts()

    assert await drop_deleted_accounts(payload=payload, accounts=accounts) == payload
    assert accounts.asked == []
