"""Preview of the seven e-mails on a developer's machine, to read them in a browser or a mail
client before they are sent."""

from html import escape
from pathlib import Path

from fanal.adapters.email.mime import to_mime
from fanal.application.emails.messages import TEMPLATE_KEY, write_email
from fanal.application.emails.samples import sample_payloads

INDEX_FILE = "index.html"
"""Page that links the previews."""


def preview_file_stem(*, position: int, template: object) -> str:
    """Return the name of the files of a preview, without extension: its position, then its
    template, such as `1-password_reset`."""
    return f"{position}-{template}"


def write_index(*, folder: Path, entries: list[tuple[str, str]]) -> Path:
    """Write the page that links each preview by its subject.

    Args:
        folder: Folder of the previews.
        entries: Name of the HTML file and subject of each e-mail, in order.
    """
    items = "\n".join(
        f'<li><a href="{escape(file_name)}">{escape(subject)}</a></li>'
        for file_name, subject in entries
    )
    index = folder / INDEX_FILE
    index.write_text(
        '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
        "<title>Fanal, e-mails</title>\n</head>\n<body>\n"
        f"<ol>\n{items}\n</ol>\n</body>\n</html>\n",
        encoding="utf-8",
    )
    return index


def preview_emails(*, folder: Path, web_app_url: str) -> Path:
    """Write each of the seven e-mails, with the values of the Emails mockup, as an HTML page, a
    plain text and a MIME message (`.eml`) that a mail client opens, then a page that links them.

    Args:
        folder: Folder of the previews, created when missing; its files of the same names are
            replaced.
        web_app_url: Address of the web app, where the logo and the links lead.

    Returns:
        The page that links the previews.
    """
    folder.mkdir(parents=True, exist_ok=True)
    entries: list[tuple[str, str]] = []
    for position, payload in enumerate(sample_payloads(), start=1):
        message = write_email(payload=payload, web_app_url=web_app_url)
        stem = preview_file_stem(position=position, template=payload[TEMPLATE_KEY])
        (folder / f"{stem}.html").write_text(message.html, encoding="utf-8")
        (folder / f"{stem}.txt").write_text(message.text, encoding="utf-8")
        (folder / f"{stem}.eml").write_bytes(to_mime(message).as_bytes())
        entries.append((f"{stem}.html", message.subject))
    return write_index(folder=folder, entries=entries)
