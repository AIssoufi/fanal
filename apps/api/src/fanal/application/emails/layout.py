"""Common layout of the e-mails of Fanal, from the EmailTemplate mockup.

An e-mail is described by its blocks: a greeting, a title, one or two sentences, an optional
quote with its label, an optional sentence after it, one button with its link, an optional note,
and the reason why it was sent. The same blocks are written as plain text, here, and as HTML, in
`html_layout`, in the same order.
"""

import re
from dataclasses import dataclass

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

BLOCK_SEPARATOR = "\n\n"
"""Blank line between two blocks of the plain text."""

FRENCH_SPACES = re.compile(r"(?<=«) | (?=[»:;!?])")
"""Spaces after « and before », :, ;, ! and ?, which French typography never ends a line on."""

NO_BREAK_SPACE = "\u00a0"
"""Space that keeps the words on both sides on the same line, in the plain text."""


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


def keep_french_punctuation(text: str) -> str:
    """Return a plain text whose spaces around French punctuation do not break, so that a narrow
    screen never leaves « or : alone at the start or the end of a line."""
    return FRENCH_SPACES.sub(NO_BREAK_SPACE, text)


def render_text(*, content: EmailContent, web_app_url: str) -> str:
    """Return the plain text of an e-mail, as the Emails mockup writes it: its blocks in order, one
    blank line apart, the button as « Libellé : » then the link, then « Fanal » and the footer
    after « -- », its spaces around French punctuation kept with their word.

    Args:
        content: Blocks of the e-mail.
        web_app_url: Address of the web app, for the link to the privacy policy.
    """
    quote = content.quote
    blocks = [
        content.greeting,
        content.title,
        content.sentences,
        quote.label if quote else None,
        f"« {quote.text} »" if quote else None,
        content.after,
        f"{content.button.label} :\n{content.button.link}",
        content.note,
        SIGNATURE,
    ]
    footer = "\n".join(
        [
            FOOTER_SEPARATOR,
            content.reason,
            FOOTER_SIGNATURE,
            f"{PRIVACY_LABEL} : {privacy_link(web_app_url)}",
        ]
    )
    body = BLOCK_SEPARATOR.join(block for block in blocks if block)
    return keep_french_punctuation(f"{body}{BLOCK_SEPARATOR}{footer}\n")
