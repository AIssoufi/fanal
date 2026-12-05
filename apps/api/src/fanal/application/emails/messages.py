"""E-mails of Fanal: the jobs that ask for them, and their texts, in French like the interface.

A use case adds a `send_email` job whose payload names a template and holds its values. The
dispatcher writes the message from it when the job is due, then keeps only the template: a
payload may hold a secret, such as the token of a password reset link.
"""

import uuid
from collections.abc import Sequence
from dataclasses import dataclass
from enum import StrEnum
from urllib.parse import urlencode

from fanal.application.jobs.ports import JobPayload
from fanal.domain.jobs import MAX_ATTEMPTS
from fanal.domain.posts import ReviewDecision
from fanal.domain.social_accounts import NETWORK_NAMES, Network
from fanal.domain.workspaces import Role

SEND_EMAIL_JOB = "send_email"
"""Kind of the jobs that send an e-mail."""

TEMPLATE_KEY = "template"
"""Member of a payload that names its template, the only one kept once the e-mail is sent."""

RESET_LINK_PATH = "/mot-de-passe-oublie"
"""Page of the web app where a password reset link leads."""

RESET_LINK_PARAMETER = "jeton"
"""Query parameter of that page that holds the token of the link."""

RESET_LINK_SUBJECT = "Choisir un nouveau mot de passe Fanal"
"""Subject of the e-mail of a password reset link."""

RESET_LINK_TEXT = """Bonjour {name},

Pour choisir un nouveau mot de passe, ouvrez ce lien :
{link}

Il reste valable une heure et ne sert qu’une fois. Si vous n’avez rien demandé, ignorez ce \
message : votre mot de passe ne change pas.

Fanal
"""
"""Text of the e-mail of a password reset link, with the name of the user and the link."""


INVITATION_LINK_PATH = "/invitation"
"""Page of the web app where the link of an invitation leads (T15c)."""

INVITATION_LINK_PARAMETER = "jeton"
"""Query parameter of that page that holds the token of the invitation."""

INVITATION_SUBJECT = "{inviter} vous invite sur Fanal"
"""Subject of the e-mail of an invitation, with the name of the admin who sent it."""

INVITATION_TEXT = """Bonjour,

{inviter} vous invite à rejoindre l’espace {workspace} sur Fanal, avec le rôle {role}.

Pour accepter l’invitation, ouvrez ce lien :
{link}

Il reste valable 7 jours et ne sert qu’une fois. Si vous n’attendiez pas cette invitation, \
ignorez ce message.

Fanal
"""
"""Text of the e-mail of an invitation, with the admin, the workspace, the role and the link."""

ROLE_NAMES: dict[Role, str] = {
    Role.ADMIN: "administrateur",
    Role.EDITOR: "rédacteur",
    Role.VIEWER: "lecteur",
}
"""Name of each role in the e-mails, as the InviteMember mockup writes it in a sentence."""

TEAM_PAGE_PATH = "/comptes"
"""Page of the web app that shows the team, where an admin answers a request of the editor role."""

HOME_PAGE_PATH = "/"
"""Dashboard of the web app, which a member opens once their role changed."""

ACCESS_REQUEST_SUBJECT = "{requester} demande l’accès rédacteur sur Fanal"
"""Subject of the e-mail of a request of the editor role, with the name of the viewer who asks."""

ACCESS_REQUEST_TEXT = """Bonjour {admin},

{requester} ({email}) a un accès en lecture à l’espace {workspace} et demande l’accès \
rédacteur, pour créer des publications.

Pour lui répondre, ouvrez l’équipe :
{link}

Fanal
"""
"""Text of the e-mail of a request of the editor role, with the admin who receives it, the
viewer who asks, their address, the workspace and the link to the team."""

ROLE_CHANGED_SUBJECT = "Votre rôle sur Fanal a changé"
"""Subject of the e-mail to a member whose role an admin changed."""

ROLE_CHANGED_TEXT = """Bonjour {name},

{admin} a changé votre rôle dans l’espace {workspace} : vous êtes maintenant {role}.

Pour ouvrir Fanal :
{link}

Fanal
"""
"""Text of the e-mail to a member whose role an admin changed, with the member, the admin, the
workspace, the new role and the link to the web app."""

POST_PAGE_PATH = "/publier"
"""Page of the web app of a post, which shows the failure of a failed post (T13f), or the
comment of a review (T16)."""

POST_APPROVED_SUBJECT = "Votre publication est validée"
"""Subject of the e-mail to the member whose submitted post an admin approved."""

POST_APPROVED_TEXT = """Bonjour {name},

{reviewer} a validé {post}. Elle est programmée et partira à la date prévue.
{note}
Pour la retrouver :
{link}

Fanal
"""
"""Text of the e-mail of an approved post, with the member who submitted it, the admin, the post,
the comment of the admin, if any, and the link to the post."""

POST_APPROVED_NOTE = """
Son commentaire :

{comment}
"""
"""Comment of the admin in the e-mail of an approved post, between the decision and the link."""

CHANGES_REQUESTED_SUBJECT = "Des modifications sont demandées sur votre publication"
"""Subject of the e-mail to the member whose submitted post an admin sent back."""

CHANGES_REQUESTED_TEXT = """Bonjour {name},

{reviewer} demande des modifications sur {post} :

{comment}

La publication revient dans vos brouillons. Modifiez-la puis soumettez-la de nouveau :
{link}

Fanal
"""
"""Text of the e-mail of a request of changes, with the member who submitted the post, the admin,
the post, the comment of the admin and the link to the post."""

POST_START_LENGTH = 50
"""Most characters of the text of a post that name it in an e-mail, when it has no title."""

WORD_SEPARATOR = " "
"""Separator of the words of a text, once its blanks are joined."""

TRAILING_PUNCTUATION = " ,.;:!?"
"""Marks dropped from the end of a cut text, before its ellipsis."""

PUBLISH_FAILED_SUBJECT = "Votre publication n’est pas partie sur {networks}"
"""Subject of the e-mail of a failed post, with the networks that refused it."""

PUBLISH_FAILED_TEXT = """Bonjour {name},

Fanal n’a pas pu publier {post} sur {networks}, malgré {attempts} tentatives.

Pour lire la réponse du réseau et réessayer, ouvrez ce lien :
{link}

Fanal
"""
"""Text of the e-mail of a failed post, with the name of its author, the post, the networks that
refused it, the number of tries and the link to the post."""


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
    """E-mail ready to send, in plain text."""

    to: str
    subject: str
    text: str


class InvalidEmailPayloadError(ValueError):
    """The payload of a `send_email` job names no known template, or lacks one of its values."""


def password_reset_payload(*, to: str, name: str, token: str) -> JobPayload:
    """Return the payload of the job that sends a password reset link.

    Args:
        to: Address of the user.
        name: Name of the user, to greet them.
        token: Token of the link, in clear.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.PASSWORD_RESET.value,
        "to": to,
        "name": name,
        "token": token,
    }


def invitation_payload(
    *, to: str, inviter: str, workspace: str, role: Role, token: str
) -> JobPayload:
    """Return the payload of the job that sends the link of an invitation.

    Args:
        to: Address of the guest.
        inviter: Name of the admin who invites them.
        workspace: Name of the workspace they are invited to.
        role: Role that they get there.
        token: Token of the link, in clear.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.INVITATION.value,
        "to": to,
        "inviter": inviter,
        "workspace": workspace,
        "role": role.value,
        "token": token,
    }


def access_request_payload(
    *, to: str, admin: str, requester: str, requester_email: str, workspace: str
) -> JobPayload:
    """Return the payload of the job that sends a request of the editor role to an admin.

    Args:
        to: Address of the admin.
        admin: Name of the admin, to greet them.
        requester: Name of the viewer who asks.
        requester_email: Address of the viewer, so that the admin knows who asks.
        workspace: Name of their workspace.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.ACCESS_REQUEST.value,
        "to": to,
        "admin": admin,
        "requester": requester,
        "requester_email": requester_email,
        "workspace": workspace,
    }


def role_changed_payload(
    *, to: str, name: str, admin: str, workspace: str, role: Role
) -> JobPayload:
    """Return the payload of the job that tells a member that an admin changed their role.

    Args:
        to: Address of the member.
        name: Name of the member, to greet them.
        admin: Name of the admin who changed the role.
        workspace: Name of the workspace.
        role: New role of the member.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.ROLE_CHANGED.value,
        "to": to,
        "name": name,
        "admin": admin,
        "workspace": workspace,
        "role": role.value,
    }


def post_approved_payload(
    *,
    to: str,
    name: str,
    reviewer: str,
    post_id: uuid.UUID,
    post_name: str,
    comment: str | None = None,
) -> JobPayload:
    """Return the payload of the job that tells a member that an admin approved their post.

    Args:
        to: Address of the member who submitted the post.
        name: Name of that member, to greet them.
        reviewer: Name of the admin who approved it.
        post_id: Id of the post, for the link to its page.
        post_name: How the e-mail names the post, from `name_post`.
        comment: What the admin adds, left out of the payload when there is none.
    """
    payload: JobPayload = {
        TEMPLATE_KEY: EmailTemplate.POST_APPROVED.value,
        "to": to,
        "name": name,
        "reviewer": reviewer,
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
    *, to: str, name: str, reviewer: str, post_id: uuid.UUID, post_name: str, comment: str
) -> JobPayload:
    """Return the payload of the job that tells a member that an admin asked for changes.

    Args:
        to: Address of the member who submitted the post.
        name: Name of that member, to greet them.
        reviewer: Name of the admin who asked for changes.
        post_id: Id of the post, for the link to its page.
        post_name: How the e-mail names the post, from `name_post`.
        comment: What the admin asks to change.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.CHANGES_REQUESTED.value,
        "to": to,
        "name": name,
        "reviewer": reviewer,
        "post_id": str(post_id),
        "post_name": post_name,
        "comment": comment,
    }


def publish_failed_payload(
    *, to: str, name: str, post_id: uuid.UUID, post_name: str, networks: Sequence[Network]
) -> JobPayload:
    """Return the payload of the job that tells the author of a post that it failed.

    Args:
        to: Address of the author.
        name: Name of the author, to greet them.
        post_id: Id of the post, for the link to its page.
        post_name: How the e-mail names the post, from `name_post`.
        networks: Networks that refused the post, in their order.
    """
    return {
        TEMPLATE_KEY: EmailTemplate.PUBLISH_FAILED.value,
        "to": to,
        "name": name,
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


def approval_note(payload: JobPayload) -> str:
    """Return the comment of an approval as the e-mail quotes it, or nothing without one.

    A payload queued before approvals took a comment has none.

    Raises:
        InvalidEmailPayloadError: When the comment is not a text.
    """
    if payload.get("comment") is None:
        return ""
    return POST_APPROVED_NOTE.format(comment=read_text(payload, "comment"))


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


def write_invitation(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that invites a person to join a workspace.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    inviter = read_text(payload, "inviter")
    link = invitation_link(web_app_url=web_app_url, token=read_text(payload, "token"))
    return EmailMessage(
        to=read_text(payload, "to"),
        subject=INVITATION_SUBJECT.format(inviter=inviter),
        text=INVITATION_TEXT.format(
            inviter=inviter,
            workspace=read_text(payload, "workspace"),
            role=ROLE_NAMES[read_role(payload)],
            link=link,
        ),
    )


def write_access_request(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that sends a request of the editor role to an admin.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    requester = read_text(payload, "requester")
    return EmailMessage(
        to=read_text(payload, "to"),
        subject=ACCESS_REQUEST_SUBJECT.format(requester=requester),
        text=ACCESS_REQUEST_TEXT.format(
            admin=read_text(payload, "admin"),
            requester=requester,
            email=read_text(payload, "requester_email"),
            workspace=read_text(payload, "workspace"),
            link=f"{web_app_url}{TEAM_PAGE_PATH}",
        ),
    )


def write_role_changed(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells a member that an admin changed their role.

    Raises:
        InvalidEmailPayloadError: When a value is missing, or the role is unknown.
    """
    return EmailMessage(
        to=read_text(payload, "to"),
        subject=ROLE_CHANGED_SUBJECT,
        text=ROLE_CHANGED_TEXT.format(
            name=read_text(payload, "name"),
            admin=read_text(payload, "admin"),
            workspace=read_text(payload, "workspace"),
            role=ROLE_NAMES[read_role(payload)],
            link=f"{web_app_url}{HOME_PAGE_PATH}",
        ),
    )


def write_publish_failed(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells the author of a post that it failed.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    networks = list_networks(read_networks(payload))
    link = post_page_link(web_app_url=web_app_url, post_id=read_post_id(payload))
    return EmailMessage(
        to=read_text(payload, "to"),
        subject=PUBLISH_FAILED_SUBJECT.format(networks=networks),
        text=PUBLISH_FAILED_TEXT.format(
            name=read_text(payload, "name"),
            post=f"« {read_text(payload, 'post_name')} »",
            networks=networks,
            attempts=MAX_ATTEMPTS,
            link=link,
        ),
    )


def write_post_approved(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells a member that an admin approved their post.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    return EmailMessage(
        to=read_text(payload, "to"),
        subject=POST_APPROVED_SUBJECT,
        text=POST_APPROVED_TEXT.format(
            name=read_text(payload, "name"),
            reviewer=read_text(payload, "reviewer"),
            post=f"« {read_text(payload, 'post_name')} »",
            note=approval_note(payload),
            link=post_page_link(web_app_url=web_app_url, post_id=read_post_id(payload)),
        ),
    )


def write_changes_requested(*, payload: JobPayload, web_app_url: str) -> EmailMessage:
    """Return the e-mail that tells a member that an admin asked for changes on their post.

    Raises:
        InvalidEmailPayloadError: When a value is missing.
    """
    return EmailMessage(
        to=read_text(payload, "to"),
        subject=CHANGES_REQUESTED_SUBJECT,
        text=CHANGES_REQUESTED_TEXT.format(
            name=read_text(payload, "name"),
            reviewer=read_text(payload, "reviewer"),
            post=f"« {read_text(payload, 'post_name')} »",
            comment=read_text(payload, "comment"),
            link=post_page_link(web_app_url=web_app_url, post_id=read_post_id(payload)),
        ),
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
        link = password_reset_link(web_app_url=web_app_url, token=read_text(payload, "token"))
        return EmailMessage(
            to=read_text(payload, "to"),
            subject=RESET_LINK_SUBJECT,
            text=RESET_LINK_TEXT.format(name=read_text(payload, "name"), link=link),
        )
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
    """Return what a `send_email` job keeps once sent: its template, without the address, the
    name nor any token."""
    return {TEMPLATE_KEY: payload.get(TEMPLATE_KEY)}
