"""E-mails of Fanal: the jobs that ask for them, and their texts, in French like the interface.

A use case adds a `send_email` job whose payload names a template and holds its values. The
dispatcher writes the message from it when the job is due, then keeps only the template: a
payload may hold a secret, such as the token of a password reset link.
"""

from dataclasses import dataclass
from enum import StrEnum
from urllib.parse import urlencode

from fanal.application.jobs.ports import JobPayload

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


class EmailTemplate(StrEnum):
    """Kind of e-mail, which says how to write it from the values of its payload."""

    PASSWORD_RESET = "password_reset"  # noqa: S105 (name of a template)
    """Link to choose a new password, valid for an hour."""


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


def password_reset_link(*, web_app_url: str, token: str) -> str:
    """Return the address of the page of the web app that a password reset link opens."""
    query = urlencode({RESET_LINK_PARAMETER: token})
    return f"{web_app_url}{RESET_LINK_PATH}?{query}"


def read_text(payload: JobPayload, key: str) -> str:
    """Return a text value of a payload.

    Raises:
        InvalidEmailPayloadError: When the value is missing, or is not a text.
    """
    value = payload.get(key)
    if not isinstance(value, str):
        raise InvalidEmailPayloadError(f"The payload lacks a text {key!r}.")
    return value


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
    raise InvalidEmailPayloadError(f"Unknown e-mail template: {template!r}.")


def sent_payload(payload: JobPayload) -> JobPayload:
    """Return what a `send_email` job keeps once sent: its template, without the address, the
    name nor any token."""
    return {TEMPLATE_KEY: payload.get(TEMPLATE_KEY)}
