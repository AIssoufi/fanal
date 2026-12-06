"""Common layout of the e-mails of Fanal, from the EmailTemplate mockup.

An e-mail is described by its blocks: a greeting, a title, one or two sentences, an optional
quote with its label, an optional sentence after it, one button with its link, an optional note,
and the reason why it was sent. The same blocks are written as plain text and as HTML, in the
same order; the HTML gets its table layout and inline styles in a later step (T23g, session 2).
"""

from dataclasses import dataclass
from html import escape

GREETING = "Bonjour"
"""Start of the greeting, before the name of the person: « Bonjour Camille Roux, »."""

SIGNATURE = "Fanal"
"""Signature of the plain text, before the footer."""

FOOTER_SEPARATOR = "--"
"""Line that parts the footer from the rest of the plain text, as the mockup writes it."""

FOOTER_SIGNATURE = "Fanal, démo technique d’Adam Issoufi"
"""Who sends the e-mails, in the footer."""

PRIVACY_LABEL = "Confidentialité"
"""Label of the link to the privacy policy, in the footer."""

PRIVACY_PAGE_PATH = "/confidentialite"
"""Page of the web app with the privacy policy (T23d)."""

LINK_FALLBACK = "Le bouton ne s’ouvre pas ? Copiez ce lien dans votre navigateur :"
"""Sentence of the HTML above the link of the button, written in clear."""

FOOTER_SPACER = " · "
"""Separator of the signature and the privacy link in the footer of the HTML."""

BLOCK_SEPARATOR = "\n\n"
"""Blank line between two blocks of the plain text."""


@dataclass(frozen=True)
class EmailButton:
    """The single action of an e-mail: a verb in the infinitive and where it leads."""

    label: str
    link: str


@dataclass(frozen=True)
class EmailQuote:
    """Text quoted as it was written, such as the comment of an admin, under its label."""

    text: str
    label: str | None = None
    """Line above the quote, such as « Son commentaire : »; none when the sentence before
    introduces it."""


@dataclass(frozen=True)
class EmailContent:
    """Blocks of an e-mail, in the order of the EmailTemplate mockup."""

    greeting: str
    """« Bonjour Camille Roux, », or « Bonjour, » without a name."""
    title: str
    """What happened, in a few words."""
    sentences: str
    """Who did what, on what, in one or two sentences."""
    button: EmailButton
    reason: str
    """Why the person gets the e-mail: « Vous recevez cet e-mail parce que … »."""
    quote: EmailQuote | None = None
    after: str | None = None
    """What the person may do, before the button."""
    note: str | None = None
    """How long the link lasts, or what to do when the e-mail is not for them, after the link."""


def greet(name: str | None = None) -> str:
    """Return the greeting of an e-mail, with the name of the person when it is known.

    Example:
        "Bonjour Camille Roux,", or "Bonjour," without a name
    """
    known = (name or "").strip()
    return f"{GREETING} {known}," if known else f"{GREETING},"


def privacy_link(web_app_url: str) -> str:
    """Return the address of the privacy policy of the web app."""
    return f"{web_app_url}{PRIVACY_PAGE_PATH}"


def render_text(*, content: EmailContent, web_app_url: str) -> str:
    """Return the plain text of an e-mail: its blocks in order, one blank line apart, the button
    as « Libellé : » then the link, and the footer after « -- ».

    Args:
        content: Blocks of the e-mail.
        web_app_url: Address of the web app, for the link to the privacy policy.
    """
    quote = content.quote
    quoted = None
    if quote is not None:
        text = f"« {quote.text} »"
        quoted = f"{quote.label}\n{text}" if quote.label else text
    blocks = [
        content.greeting,
        content.title,
        content.sentences,
        quoted,
        content.after,
        f"{content.button.label} :\n{content.button.link}",
        content.note,
    ]
    footer = "\n".join(
        [
            SIGNATURE,
            FOOTER_SEPARATOR,
            content.reason,
            FOOTER_SIGNATURE,
            f"{PRIVACY_LABEL} : {privacy_link(web_app_url)}",
        ]
    )
    body = BLOCK_SEPARATOR.join(block for block in blocks if block)
    return f"{body}{BLOCK_SEPARATOR}{footer}\n"


def html_text(text: str) -> str:
    """Return a text escaped for HTML, its line breaks kept as `<br>`."""
    return "<br>".join(escape(line) for line in text.split("\n"))


def html_link(*, link: str, label: str) -> str:
    """Return an HTML link, its address and its label escaped."""
    return f'<a href="{escape(link)}">{escape(label)}</a>'


def render_html(*, content: EmailContent, subject: str, web_app_url: str) -> str:
    """Return the HTML of an e-mail: the same blocks as the plain text, each value escaped, the
    link of the button written again in clear under it.

    Args:
        content: Blocks of the e-mail.
        subject: Subject of the e-mail, as the title of the document.
        web_app_url: Address of the web app, for the link to the privacy policy.
    """
    button = content.button
    parts = [
        f"<p>{escape(SIGNATURE)}</p>",
        f"<p>{html_text(content.greeting)}</p>",
        f"<h1>{html_text(content.title)}</h1>",
        f"<p>{html_text(content.sentences)}</p>",
    ]
    if content.quote is not None:
        if content.quote.label:
            parts.append(f"<p>{html_text(content.quote.label)}</p>")
        parts.append(f"<blockquote>{html_text(content.quote.text)}</blockquote>")
    if content.after:
        parts.append(f"<p>{html_text(content.after)}</p>")
    parts.append(f"<p>{html_link(link=button.link, label=button.label)}</p>")
    clear_link = html_link(link=button.link, label=button.link)
    parts.append(f"<p>{escape(LINK_FALLBACK)}<br>{clear_link}</p>")
    if content.note:
        parts.append(f"<p>{html_text(content.note)}</p>")
    privacy = html_link(link=privacy_link(web_app_url), label=PRIVACY_LABEL)
    parts.extend(
        [
            "<hr>",
            f"<p>{html_text(content.reason)}</p>",
            f"<p>{escape(FOOTER_SIGNATURE)}{FOOTER_SPACER}{privacy}</p>",
        ]
    )
    body = "\n".join(parts)
    return (
        '<!DOCTYPE html>\n<html lang="fr">\n<head>\n<meta charset="utf-8">\n'
        f"<title>{escape(subject)}</title>\n</head>\n<body>\n{body}\n</body>\n</html>\n"
    )
