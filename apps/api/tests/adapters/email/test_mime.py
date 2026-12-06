"""Tests of the e-mails as MIME messages, plain text and HTML side by side."""

from email import message_from_bytes
from email.policy import default

from fanal.adapters.email.mime import to_mime
from fanal.application.emails.messages import EmailMessage

MESSAGE = EmailMessage(
    to="camille@maisonlumen.fr",
    subject="Choisir un nouveau mot de passe Fanal",
    text="Bonjour Camille Roux,\n\nChoisissez un nouveau mot de passe\n",
    html="<!DOCTYPE html>\n<p>Bonjour Camille Roux,</p>\n",
)
"""E-mail of the tests."""


def test_writes_the_plain_text_then_the_html_as_alternatives() -> None:
    mime = message_from_bytes(to_mime(MESSAGE).as_bytes(), policy=default)

    assert mime.get_content_type() == "multipart/alternative"
    parts = list(mime.iter_parts())
    assert [part.get_content_type() for part in parts] == ["text/plain", "text/html"]
    assert [part.get_content_charset() for part in parts] == ["utf-8", "utf-8"]
    assert parts[0].get_content() == MESSAGE.text
    assert parts[1].get_content() == MESSAGE.html


def test_names_the_sender_the_recipient_and_the_subject() -> None:
    mime = to_mime(MESSAGE)

    assert mime["From"] == "Fanal <fanal@mail.issoufi.fr>"
    assert mime["Reply-To"] == "fanal@issoufi.fr"
    assert mime["To"] == "camille@maisonlumen.fr"
    assert mime["Subject"] == "Choisir un nouveau mot de passe Fanal"


def test_takes_another_sender() -> None:
    mime = to_mime(MESSAGE, sender="Fanal <test@example.org>", reply_to="test@example.org")

    assert (mime["From"], mime["Reply-To"]) == ("Fanal <test@example.org>", "test@example.org")
