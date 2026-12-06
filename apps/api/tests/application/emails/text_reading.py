"""Reading of the plain text of an e-mail as a reader sees it, its no-break spaces read as plain
spaces: the tests of the layout check where they go, the others the words of the e-mails."""

from fanal.application.emails.layout import NO_BREAK_SPACE


def read_text(text: str) -> str:
    """Return a plain text with its no-break spaces as plain spaces."""
    return text.replace(NO_BREAK_SPACE, " ")
