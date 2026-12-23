"""E-mails of Fanal: the jobs that ask for them, and their texts, in French like the interface.

A use case adds a `send_email` job whose payload names a template and holds its values. The
dispatcher writes the message from it when the job is due, then keeps only the template, whether
the e-mail left or failed for good: a payload may hold a secret, such as the token of a password
reset link.

A payload also holds the ids of the accounts it is about, its recipient and the person it names,
so that the e-mail follows the deletion of an account (`former_members.py`).
"""

import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum
from urllib.parse import urlencode

from fanal.application.emails import texts
from fanal.application.emails.html_layout import render_html
from fanal.application.emails.layout import (
    EmailButton,
    EmailContent,
    EmailQuote,
    greet,
    render_text,
)
from fanal.application.jobs.ports import JobPayload
from fanal.domain.jobs import MAX_ATTEMPTS
from fanal.domain.posts import ReviewDecision
from fanal.domain.social_accounts import NETWORK_NAMES, Network
from fanal.domain.workspaces import Role

SEND_EMAIL_JOB = "send_email"
"""Kind of the jobs that send an e-mail."""

TEMPLATE_KEY = "template"
"""Member of a payload that names its template, the only one kept once the e-mail is sent."""

RECIPIENT_KEY = "recipient_id"
"""Member of a payload that holds the id of the account it is sent to; an invitation has none,
since its guest may have no account."""

PERSON_KEY = "person_id"
"""Member of a payload that holds the id of the account of the person that the e-mail names,
such as the admin who approved a post."""

RESET_LINK_PATH = "/mot-de-passe-oublie"
"""Page of the web app where a password reset link leads."""

RESET_LINK_PARAMETER = "jeton"
"""Query parameter of that page that holds the token of the link."""

INVITATION_LINK_PATH = "/invitation"
"""Page of the web app where the link of an invitation leads (T15c)."""

INVITATION_LINK_PARAMETER = "jeton"
"""Query parameter of that page that holds the token of the invitation."""

TEAM_PAGE_PATH = "/comptes"
"""Page of the web app that shows the team, where an admin answers a request of the editor role."""

HOME_PAGE_PATH = "/"
"""Dashboard of the web app, which a member opens once their role changed."""

POST_PAGE_PATH = "/publier"
"""Page of the web app of a post, which shows the failure of a failed post (T13f), or the
comment of a review (T16)."""

POST_START_LENGTH = 50
"""Most characters of the text of a post that name it in an e-mail, when it has no title."""

WORD_SEPARATOR = " "
"""Separator of the words of a text, once its blanks are joined."""

TRAILING_PUNCTUATION = " ,.;:!?"
"""Marks dropped from the end of a cut text, before its ellipsis."""


class EmailTemplate(StrEnum):
    """Kind of e-mail, which says how to write it from the values of its payload."""

    PASSWORD_RESET = "password_reset"  # noqa: S105 (name of a template)
    """Link to choose a new password, valid for an hour."""
    PUBLISH_FAILED = "publish_failed"
    """A post failed on some of its networks, after its last try: to its author."""
    INVITATION = "invitation"
    """Link to join a workspace, valid for 7 days."""
    ACCESS_REQUEST = "access_request"
    """A viewer asks for the editor role: to an admin of their workspace."""
    ROLE_CHANGED = "role_changed"
    """An admin changed the role of a member: to that member."""
    POST_APPROVED = "post_approved"
    """An admin approved a submitted post: to the member who submitted it."""
    CHANGES_REQUESTED = "changes_requested"
    """An admin asked for changes on a submitted post: to the member who submitted it."""


@dataclass(frozen=True)
class EmailMessage:
    """E-mail ready to send, in plain text and in HTML, with the same blocks."""

    to: str
    subject: str
    text: str
    html: str


class InvalidEmailPayloadError(ValueError):
    """The payload of a `send_email` job names no known template, or lacks one of its values."""


def password_reset_payload(
    *, to: str, recipient_id: uuid.UUID, name: str, token: str
) -> JobPayload:
    """Return the payload of the job that sends a password reset link.

    Args:
        to: Address of the user.
        recipient_id: Account of the user, without which the e-mail does not leave.
        name: Name of the user, to greet them.
        token: Token of the link, in clear.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.PASSWORD_RESET.value,
        "to": to,
        RECIPIENT_KEY: str(recipient_id),
        "name": name,
        "token": token,
    }


def invitation_payload(
    *,
    to: str,
    inviter: str,
    inviter_id: uuid.UUID,
    workspace: str,
    role: Role,
    token: str,
    requires_review: bool = False,
) -> JobPayload:
    """Return the payload of the job that sends the link of an invitation.

    Args:
        to: Address of the guest.
        inviter: Name of the admin who invites them.
        inviter_id: Account of that admin.
        workspace: Name of the workspace they are invited to.
        role: Role that they get there.
        token: Token of the link, in clear.
        requires_review: Whether their posts go through a review, which the e-mail tells.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.INVITATION.value,
        "to": to,
        "inviter": inviter,
        PERSON_KEY: str(inviter_id),
        "workspace": workspace,
        "role": role.value,
        "token": token,
        "requires_review": requires_review,
    }


def access_request_payload(
    *,
    to: str,
    recipient_id: uuid.UUID,
    admin: str,
    requester: str,
    requester_id: uuid.UUID,
    requester_email: str,
    workspace: str,
) -> JobPayload:
    """Return the payload of the job that sends a request of the editor role to an admin.

    Args:
        to: Address of the admin.
        recipient_id: Account of the admin, without which the e-mail does not leave.
        admin: Name of the admin, to greet them.
        requester: Name of the viewer who asks.
        requester_id: Account of the viewer, without which the request does not leave.
        requester_email: Address of the viewer, so that the admin knows who asks.
        workspace: Name of their workspace.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.ACCESS_REQUEST.value,
        "to": to,
        RECIPIENT_KEY: str(recipient_id),
        "admin": admin,
        "requester": requester,
        PERSON_KEY: str(requester_id),
        "requester_email": requester_email,
        "workspace": workspace,
    }


def role_changed_payload(
    *,
    to: str,
    recipient_id: uuid.UUID,
    name: str,
    admin: str,
    admin_id: uuid.UUID,
    workspace: str,
    role: Role,
) -> JobPayload:
    """Return the payload of the job that tells a member that an admin changed their role.

    Args:
        to: Address of the member.
        recipient_id: Account of the member, without which the e-mail does not leave.
        name: Name of the member, to greet them.
        admin: Name of the admin who changed the role.
        admin_id: Account of that admin.
        workspace: Name of the workspace.
        role: New role of the member.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.ROLE_CHANGED.value,
        "to": to,
        RECIPIENT_KEY: str(recipient_id),
        "name": name,
        "admin": admin,
        PERSON_KEY: str(admin_id),
        "workspace": workspace,
        "role": role.value,
    }


def post_approved_payload(
    *,
    to: str,
    recipient_id: uuid.UUID,
    name: str,
    reviewer: str,
    reviewer_id: uuid.UUID,
    workspace: str,
    post_id: uuid.UUID,
    post_name: str,
    comment: str | None = None,
) -> JobPayload:
    """Return the payload of the job that tells a member that an admin approved their post.

    Args:
        to: Address of the member who submitted the post.
        recipient_id: Account of the member, without which the e-mail does not leave.
        name: Name of that member, to greet them.
        reviewer: Name of the admin who approved it.
        reviewer_id: Account of that admin.
        workspace: Name of the workspace, which the reason of the e-mail names.
        post_id: Id of the post, for the link to its page.
        post_name: How the e-mail names the post, from `name_post`.
        comment: What the admin adds, left out of the payload when there is none.
    """
    payload: JobPayload = {
        TEMPLATE_KEY: EmailTemplate.POST_APPROVED.value,
        "to": to,
        RECIPIENT_KEY: str(recipient_id),
        "name": name,
        "reviewer": reviewer,
        PERSON_KEY: str(reviewer_id),
        "workspace": workspace,
        "post_id": str(post_id),
        "post_name": post_name,
    }
    if comment is not None:
        payload["comment"] = comment
    return payload


DECISION_TEMPLATES: dict[ReviewDecision, EmailTemplate] = {
    ReviewDecision.APPROVED: EmailTemplate.POST_APPROVED,
    ReviewDecision.CHANGES_REQUESTED: EmailTemplate.CHANGES_REQUESTED,
}
"""Template of the e-mail that tells each decision of a review to the member who submitted."""


def decision_email_matching(*, decision: ReviewDecision, post_id: uuid.UUID) -> JobPayload:
    """Return the values that the payload of the e-mail of a decision on a post holds, to find
    its job while it waits in the queue."""
    return {TEMPLATE_KEY: DECISION_TEMPLATES[decision].value, "post_id": str(post_id)}


def changes_requested_payload(
    *,
    to: str,
    recipient_id: uuid.UUID,
    name: str,
    reviewer: str,
    reviewer_id: uuid.UUID,
    workspace: str,
    post_id: uuid.UUID,
    post_name: str,
    comment: str,
) -> JobPayload:
    """Return the payload of the job that tells a member that an admin asked for changes.

    Args:
        to: Address of the member who submitted the post.
        recipient_id: Account of the member, without which the e-mail does not leave.
        name: Name of that member, to greet them.
        reviewer: Name of the admin who asked for changes.
        reviewer_id: Account of that admin.
        workspace: Name of the workspace, which the reason of the e-mail names.
        post_id: Id of the post, for the link to its page.
        post_name: How the e-mail names the post, from `name_post`.
        comment: What the admin asks to change.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.CHANGES_REQUESTED.value,
        "to": to,
        RECIPIENT_KEY: str(recipient_id),
        "name": name,
        "reviewer": reviewer,
        PERSON_KEY: str(reviewer_id),
        "workspace": workspace,
        "post_id": str(post_id),
        "post_name": post_name,
        "comment": comment,
    }


def publish_failed_payload(
    *,
    to: str,
    recipient_id: uuid.UUID,
    name: str,
    workspace: str,
    post_id: uuid.UUID,
    post_name: str,
    networks: Sequence[Network],
) -> JobPayload:
    """Return the payload of the job that tells the author of a post that it failed.

    Args:
        to: Address of the author.
        recipient_id: Account of the author, without which the e-mail does not leave.
        name: Name of the author, to greet them.
        workspace: Name of the workspace, which the reason of the e-mail names.
        post_id: Id of the post, for the link to its page.
        post_name: How the e-mail names the post, from `name_post`.
        networks: Networks that refused the post, in their order.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.PUBLISH_FAILED.value,
        "to": to,
        RECIPIENT_KEY: str(recipient_id),
        "name": name,
        "workspace": workspace,
        "post_id": str(post_id),
        "post_name": post_name,
        "networks": [network.value for network in networks],
    }


def name_post(*, title: str | None, body: str) -> str:
    """Return how an e-mail names a post: its title, or else the start of its text, cut between
    two words.

    Example:
        "Ouverture du week-end", or "Nos nouvelles suspensions en verre soufflé…"
    """
    if title:
        return title
    text = WORD_SEPARATOR.join(body.split())
    if len(text) <= POST_START_LENGTH:
        return text
    # One character more tells whether the last word ends at the limit.
    cut = text[: POST_START_LENGTH + 1]
    has_word_break = WORD_SEPARATOR in cut
    start = cut.rsplit(WORD_SEPARATOR, 1)[0] if has_word_break else cut[:POST_START_LENGTH]
    return start.rstrip(TRAILING_PUNCTUATION) + "…"


def list_networks(networks: Sequence[Network]) -> str:
    """Return the names of networks as a French list.

    Example:
        "X", "LinkedIn et X", or "Facebook, LinkedIn et X"
    """
    names = [NETWORK_NAMES[network] for network in networks]
    if len(names) <= 1:
        return "".join(names)
    return ", ".join(names[:-1]) + " et " + names[-1]


def post_page_link(*, web_app_url: str, post_id: str) -> str:
    """Return the address of the page of a post in the web app."""
    return f"{web_app_url}{POST_PAGE_PATH}/{post_id}"


def password_reset_link(*, web_app_url: str, token: str) -> str:
    """Return the address of the page of the web app that a password reset link opens."""
    query = urlencode({RESET_LINK_PARAMETER: token})
    return f"{web_app_url}{RESET_LINK_PATH}?{query}"


def invitation_link(*, web_app_url: str, token: str) -> str:
    """Return the address of the page of the web app that the link of an invitation opens."""
    query = urlencode({INVITATION_LINK_PARAMETER: token})
    return f"{web_app_url}{INVITATION_LINK_PATH}?{query}"


def read_text(payload: JobPayload, key: str) -> str:
    """Return a text value of a payload.

    Raises:
        InvalidEmailPayloadError: When the value is missing, or is not a text.
    """
    value = payload.get(key)
    if not isinstance(value, str):
        raise InvalidEmailPayloadError(f"The payload lacks a text {key!r}.")
    return value


def is_former_member(payload: JobPayload, key: str) -> bool:
    """Return whether the person that a payload names under a key deleted their account since:
    `forget_person` leaves their name empty."""
    return key in payload and payload[key] is None


def read_person(payload: JobPayload, key: str) -> str:
    """Return the name of the person that an e-mail names, or "Un ancien membre" once they
    deleted their account, as at the start of a sentence.

    Raises:
        InvalidEmailPayloadError: When the value is missing, or is not a text.
    """
    if is_former_member(payload, key):
        return texts.FORMER_MEMBER
    return read_text(payload, key)


@dataclass(frozen=True)
class InvitationTexts:
    """Texts of an invitation that depend on who invites, before their values are filled in."""

    subject: str
    sentences: str
    reason: str


NAMED_INVITATION = InvitationTexts(
    subject=texts.INVITATION_SUBJECT,
    sentences=texts.INVITATION_SENTENCES,
    reason=texts.INVITATION_REASON,
)
"""Texts of an invitation, which name the admin who invites."""

FORMER_MEMBER_INVITATION = InvitationTexts(
    subject=texts.INVITATION_SUBJECT_FORMER_MEMBER,
    sentences=texts.INVITATION_SENTENCES_FORMER_MEMBER,
    reason=texts.INVITATION_REASON_FORMER_MEMBER,
)
"""Texts of an invitation whose admin deleted their account since, which name the workspace
alone."""


def approval_quote(payload: JobPayload) -> EmailQuote | None:
    """Return the comment of an approval as the e-mail quotes it, or none without one.

    A payload queued before approvals took a comment has none.

    Raises:
        InvalidEmailPayloadError: When the comment is not a text.
    """
    if payload.get("comment") is None:
        return None
    return EmailQuote(text=read_text(payload, "comment"), label=texts.POST_APPROVED_QUOTE_LABEL)


def quote_post(payload: JobPayload) -> str:
    """Return the name of the post of a payload, between quotes.

    Raises:
        InvalidEmailPayloadError: When it is missing.
    """
    return texts.POST_QUOTES.format(name=read_text(payload, "post_name"))


def read_networks(payload: JobPayload) -> list[Network]:
    """Return the networks of a payload, at least one.

    Raises:
        InvalidEmailPayloadError: When they are missing, none, or one is not a network.
    """
    values = payload.get("networks")
    if not isinstance(values, list) or not values:
        raise InvalidEmailPayloadError("The payload lacks its networks.")
    try:
        return [Network(value) for value in values]
    except ValueError as error:
        raise InvalidEmailPayloadError(f"The payload names an unknown network: {error}") from error


def read_post_id(payload: JobPayload) -> str:
    """Return the id of the post of a payload, as text.

    Raises:
        InvalidEmailPayloadError: When it is missing or not a UUID.
    """
    value = read_text(payload, "post_id")
    try:
        return str(uuid.UUID(value))
    except ValueError as error:
        raise InvalidEmailPayloadError(f"The payload names no post: {value!r}.") from error


def read_role(payload: JobPayload) -> Role:
    """Return the role of a payload.

    Raises:
        InvalidEmailPayloadError: When it is missing or not a role.
    """
    value = read_text(payload, "role")
    try:
        return Role(value)
    except ValueError as error:
        raise InvalidEmailPayloadError(f"The payload names an unknown role: {value!r}.") from error


def compose(*, to: str, subject: str, content: EmailContent, web_app_url: str) -> EmailMessage:
    """Return an e-mail from its blocks, written in plain text and in HTML."""
    return EmailMessage(
        to=to,
        subject=subject,
        text=render_text(content=content, web_app_url=web_app_url),
        html=render_html(content=content, subject=subject, web_app_url=web_app_url),
    )


def write_password_reset(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail of a password reset link.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    to = read_text(payload, "to")
    link = password_reset_link(web_app_url=web_app_url, token=read_text(payload, "token"))
    content = EmailContent(
        greeting=greet(read_text(payload, "name")),
        title=texts.RESET_TITLE,
        sentences=texts.RESET_SENTENCES,
        button=EmailButton(label=texts.RESET_BUTTON, link=link),
        note=texts.RESET_NOTE,
        reason=texts.RESET_REASON.format(email=to),
    )
    return compose(to=to, subject=texts.RESET_SUBJECT, content=content, web_app_url=web_app_url)


def write_invitation(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that invites a person to join a workspace, which tells an editor whose
    posts go through a review that an admin reads them first. It names the workspace alone once
    the admin who invites deleted their account.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    has_left = is_former_member(payload, "inviter")
    invitation = FORMER_MEMBER_INVITATION if has_left else NAMED_INVITATION
    workspace = read_text(payload, "workspace")
    role = read_role(payload)
    link = invitation_link(web_app_url=web_app_url, token=read_text(payload, "token"))
    names = {"workspace": workspace, "inviter": read_person(payload, "inviter")}
    sentences = invitation.sentences.format(
        **names,
        role=texts.ROLE_NAMES[role],
        abilities=texts.INVITATION_ABILITIES[role],
    )
    if payload.get("requires_review") is True:
        sentences = f"{sentences} {texts.INVITATION_REVIEW}"
    content = EmailContent(
        greeting=greet(),
        title=texts.INVITATION_TITLE.format(workspace=workspace),
        sentences=sentences,
        button=EmailButton(label=texts.INVITATION_BUTTON, link=link),
        note=texts.INVITATION_NOTE,
        reason=invitation.reason.format(**names),
    )
    return compose(
        to=read_text(payload, "to"),
        subject=invitation.subject.format(**names),
        content=content,
        web_app_url=web_app_url,
    )


def write_access_request(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that sends a request of the editor role to an admin.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    requester = read_text(payload, "requester")
    workspace = read_text(payload, "workspace")
    content = EmailContent(
        greeting=greet(read_text(payload, "admin")),
        title=texts.ACCESS_REQUEST_TITLE.format(requester=requester),
        sentences=texts.ACCESS_REQUEST_SENTENCES.format(
            requester=requester,
            email=read_text(payload, "requester_email"),
            workspace=workspace,
        ),
        button=EmailButton(
            label=texts.ACCESS_REQUEST_BUTTON, link=f"{web_app_url}{TEAM_PAGE_PATH}"
        ),
        note=texts.ACCESS_REQUEST_NOTE,
        reason=texts.ACCESS_REQUEST_REASON.format(workspace=workspace),
    )
    return compose(
        to=read_text(payload, "to"),
        subject=texts.ACCESS_REQUEST_SUBJECT.format(requester=requester),
        content=content,
        web_app_url=web_app_url,
    )


def write_role_changed(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells a member that an admin changed their role, and what the new
    role allows.

    Raises:
        InvalidEmailPayloadError: When a value is missing, or the role is unknown.
    """
    workspace = read_text(payload, "workspace")
    role = read_role(payload)
    content = EmailContent(
        greeting=greet(read_text(payload, "name")),
        title=texts.ROLE_CHANGED_TITLE.format(role=texts.ROLE_NAMES[role]),
        sentences=texts.ROLE_CHANGED_SENTENCES.format(
            admin=read_person(payload, "admin"),
            workspace=workspace,
            abilities=texts.ROLE_CHANGED_ABILITIES[role],
        ),
        button=EmailButton(label=texts.ROLE_CHANGED_BUTTON, link=f"{web_app_url}{HOME_PAGE_PATH}"),
        reason=texts.ROLE_CHANGED_REASON.format(workspace=workspace),
    )
    return compose(
        to=read_text(payload, "to"),
        subject=texts.ROLE_CHANGED_SUBJECT,
        content=content,
        web_app_url=web_app_url,
    )


def write_publish_failed(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells the author of a post that it failed.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    networks = list_networks(read_networks(payload))
    link = post_page_link(web_app_url=web_app_url, post_id=read_post_id(payload))
    content = EmailContent(
        greeting=greet(read_text(payload, "name")),
        title=texts.PUBLISH_FAILED_TITLE.format(networks=networks),
        sentences=texts.PUBLISH_FAILED_SENTENCES.format(
            post=quote_post(payload), networks=networks, attempts=MAX_ATTEMPTS
        ),
        after=texts.PUBLISH_FAILED_AFTER,
        button=EmailButton(label=texts.PUBLISH_FAILED_BUTTON, link=link),
        reason=texts.PUBLISH_FAILED_REASON.format(workspace=read_text(payload, "workspace")),
    )
    return compose(
        to=read_text(payload, "to"),
        subject=texts.PUBLISH_FAILED_SUBJECT.format(networks=networks),
        content=content,
        web_app_url=web_app_url,
    )


def write_post_approved(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells a member that an admin approved their post, with the comment
    of the admin when there is one.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    link = post_page_link(web_app_url=web_app_url, post_id=read_post_id(payload))
    content = EmailContent(
        greeting=greet(read_text(payload, "name")),
        title=texts.POST_APPROVED_TITLE,
        sentences=texts.POST_APPROVED_SENTENCES.format(
            reviewer=read_person(payload, "reviewer"), post=quote_post(payload)
        ),
        quote=approval_quote(payload),
        button=EmailButton(label=texts.POST_APPROVED_BUTTON, link=link),
        reason=texts.SUBMITTER_REASON.format(workspace=read_text(payload, "workspace")),
    )
    return compose(
        to=read_text(payload, "to"),
        subject=texts.POST_APPROVED_SUBJECT,
        content=content,
        web_app_url=web_app_url,
    )


def write_changes_requested(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells a member that an admin asked for changes on their post,
    quoting the comment of the admin.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    link = post_page_link(web_app_url=web_app_url, post_id=read_post_id(payload))
    content = EmailContent(
        greeting=greet(read_text(payload, "name")),
        title=texts.CHANGES_REQUESTED_TITLE,
        sentences=texts.CHANGES_REQUESTED_SENTENCES.format(
            reviewer=read_person(payload, "reviewer"), post=quote_post(payload)
        ),
        quote=EmailQuote(text=read_text(payload, "comment")),
        after=texts.CHANGES_REQUESTED_AFTER,
        button=EmailButton(label=texts.CHANGES_REQUESTED_BUTTON, link=link),
        reason=texts.SUBMITTER_REASON.format(workspace=read_text(payload, "workspace")),
    )
    return compose(
        to=read_text(payload, "to"),
        subject=texts.CHANGES_REQUESTED_SUBJECT,
        content=content,
        web_app_url=web_app_url,
    )


def write_email(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that the payload of a `send_email` job asks for.

    Args:
        payload: Template and values of the e-mail.
        web_app_url: Address of the web app, where the links of the e-mail lead.

    Raises:
        InvalidEmailPayloadError: When the template is unknown, or a value is missing.
    """
    template = payload.get(TEMPLATE_KEY)
    if template == EmailTemplate.PASSWORD_RESET:
        return write_password_reset(payload=payload, web_app_url=web_app_url)
    if template == EmailTemplate.PUBLISH_FAILED:
        return write_publish_failed(payload=payload, web_app_url=web_app_url)
    if template == EmailTemplate.INVITATION:
        return write_invitation(payload=payload, web_app_url=web_app_url)
    if template == EmailTemplate.ACCESS_REQUEST:
        return write_access_request(payload=payload, web_app_url=web_app_url)
    if template == EmailTemplate.ROLE_CHANGED:
        return write_role_changed(payload=payload, web_app_url=web_app_url)
    if template == EmailTemplate.POST_APPROVED:
        return write_post_approved(payload=payload, web_app_url=web_app_url)
    if template == EmailTemplate.CHANGES_REQUESTED:
        return write_changes_requested(payload=payload, web_app_url=web_app_url)
    raise InvalidEmailPayloadError(f"Unknown e-mail template: {template!r}.")


def sent_payload(payload: JobPayload) -> JobPayload:
    """Return what a `send_email` job keeps once it is over, sent or failed for good: its
    template, without the address, the names nor any token."""
    return {TEMPLATE_KEY: payload.get(TEMPLATE_KEY)}
