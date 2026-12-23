"""What becomes of the e-mails still in the queue about a person who deletes their account: none
leaves to them, and those that name them say "Un ancien membre"."""

import uuid
from collections.abc import Collection
from dataclasses import dataclass

from fanal.application.emails.messages import (
    PERSON_KEY,
    RECIPIENT_KEY,
    TEMPLATE_KEY,
    EmailTemplate,
)
from fanal.application.emails.ports import EmailAccounts, WaitingEmails
from fanal.application.jobs.ports import JobPayload

PERSON_NAME_KEYS: dict[str, str] = {
    EmailTemplate.INVITATION: "inviter",
    EmailTemplate.ROLE_CHANGED: "admin",
    EmailTemplate.POST_APPROVED: "reviewer",
    EmailTemplate.CHANGES_REQUESTED: "reviewer",
}
"""Member that holds the name of the person that an e-mail names, for each template that still
makes sense without them."""


@dataclass(frozen=True)
class LeavingPerson:
    """Person whose account is being deleted, as the e-mails of the queue know them."""

    id: uuid.UUID
    email: str
    name: str


def person_name_key(payload: JobPayload) -> str | None:
    """Return the member of a payload that holds the name of the person that the e-mail names, or
    none when it names nobody, or cannot do without them."""
    template = payload.get(TEMPLATE_KEY)
    return PERSON_NAME_KEYS.get(template) if isinstance(template, str) else None


def forget_person(payload: JobPayload) -> JobPayload | None:
    """Return the payload of an e-mail without the person it names, whose name is left empty, or
    none when the e-mail must not leave without them: nobody can answer the request of the editor
    role of an account that is gone."""
    if payload.get(TEMPLATE_KEY) == EmailTemplate.ACCESS_REQUEST:
        return None
    kept = {key: value for key, value in payload.items() if key != PERSON_KEY}
    name_key = person_name_key(payload)
    return kept if name_key is None else {**kept, name_key: None}


def names_person(*, payload: JobPayload, person: LeavingPerson) -> bool:
    """Return whether an e-mail names a person.

    A payload queued before it held the id of that person is recognised by the name, or by the
    address for a request of the editor role: a namesake would only lose their name in it.
    """
    if PERSON_KEY in payload:
        return bool(payload[PERSON_KEY] == str(person.id))
    if payload.get("requester_email") == person.email:
        return True
    name_key = person_name_key(payload)
    return name_key is not None and payload.get(name_key) == person.name


def settle_email_of_leaver(*, payload: JobPayload, person: LeavingPerson) -> JobPayload | None:
    """Return what a queued e-mail holds once a person deleted their account.

    Args:
        payload: Payload of an e-mail that has not left yet.
        person: Person whose account is being deleted.

    Returns:
        None when the e-mail must not leave, because it goes to that person or only makes sense
        with them; otherwise its payload, without them.
    """
    is_sent_to_them = (
        payload.get(RECIPIENT_KEY) == str(person.id) or payload.get("to") == person.email
    )
    if is_sent_to_them:
        return None
    return forget_person(payload) if names_person(payload=payload, person=person) else payload


async def settle_emails_of_leaver(
    *, person: LeavingPerson, workspace_ids: Collection[uuid.UUID], emails: WaitingEmails
) -> None:
    """Remove from the queue the e-mails that must not outlive an account being deleted, and take
    the name of the person out of the others.

    Args:
        person: Person whose account is being deleted.
        workspace_ids: Workspaces of that person, whose e-mails may name them.
        emails: E-mails still in the queue.
    """
    waiting = await emails.hold_about(
        user_id=person.id, email=person.email, workspace_ids=workspace_ids
    )
    for job_id, payload in waiting.items():
        kept = settle_email_of_leaver(payload=payload, person=person)
        if kept is None:
            await emails.drop(job_id)
        elif kept != payload:
            await emails.rewrite(job_id=job_id, payload=kept)


def read_account_id(*, payload: JobPayload, key: str) -> uuid.UUID | None:
    """Return the id of an account that a payload holds, or none when it holds no such id, such
    as a payload queued before it had one."""
    value = payload.get(key)
    if not isinstance(value, str):
        return None
    try:
        return uuid.UUID(value)
    except ValueError:
        return None


async def drop_deleted_accounts(
    *, payload: JobPayload, accounts: EmailAccounts
) -> JobPayload | None:
    """Return the payload of an e-mail about to leave, without the person it names when their
    account is gone, or none when it must not leave.

    The deletion of an account settles the e-mails of the queue itself. This check covers an
    e-mail that another request was adding at that very moment, which the deletion cannot see.
    """
    recipient_id = read_account_id(payload=payload, key=RECIPIENT_KEY)
    person_id = read_account_id(payload=payload, key=PERSON_KEY)
    about = {user_id for user_id in (recipient_id, person_id) if user_id is not None}
    if not about:
        return payload
    existing = await accounts.hold_existing(about)
    if recipient_id is not None and recipient_id not in existing:
        return None
    if person_id is not None and person_id not in existing:
        return forget_person(payload)
    return payload
