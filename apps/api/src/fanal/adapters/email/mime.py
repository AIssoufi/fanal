"""E-mails as MIME messages, their plain text and HTML side by side (multipart/alternative)."""

from email.message import EmailMessage as MimeMessage

from fanal.application.emails.messages import EmailMessage

SENDER = "Fanal <fanal@mail.issoufi.fr>"
"""Sender of the e-mails, from the EmailTemplate mockup, on the domain verified on Resend."""

REPLY_TO = "fanal@issoufi.fr"
"""Address that receives the answers, from the EmailTemplate mockup."""


def to_mime(
    message: EmailMessage, *, sender: str = SENDER, reply_to: str = REPLY_TO
) -> MimeMessage:
    """Return an e-mail as a MIME message: the plain text first, then the HTML, which the clients
    that read HTML show instead.

    Args:
        message: E-mail to write.
        sender: Address of the sender, with its name.
        reply_to: Address that receives the answers.
    """
    mime = MimeMessage()
    mime["From"] = sender
    mime["To"] = message.to
    mime["Reply-To"] = reply_to
    mime["Subject"] = message.subject
    mime.set_content(message.text)
    mime.add_alternative(message.html, subtype="html")
    return mime
