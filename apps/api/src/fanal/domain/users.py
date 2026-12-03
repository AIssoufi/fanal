"""People with an account: the rules of their e-mail address and of the names they give.

The sign-up form of the web app checks the same rules before sending, so that the API refuses
only what a user could not see coming.
"""

import re

EMAIL_MAX_LENGTH = 320
"""Longest e-mail address that RFC 5321 allows."""

NAME_MAX_LENGTH = 120
"""Longest name of a person or a workspace."""

EMAIL_PATTERN = re.compile(r"[^\s@]+@[^\s@]+\.[^\s@]+")
"""A complete address: a name, an at sign, then a domain with a dot, such as
`camille@maisonlumen.fr`. The sign-up form tests the same expression; stricter checks would
refuse addresses that the form accepts."""


def normalize_email(email: str) -> str:
    """Return the address as stored: without surrounding blanks, in lowercase.

    Two spellings of one address, such as `Camille@MaisonLumen.fr`, then lead to one account.
    """
    return email.strip().lower()


def is_complete_email(email: str) -> bool:
    """Tell whether a normalized address is complete and not too long."""
    return len(email) <= EMAIL_MAX_LENGTH and EMAIL_PATTERN.fullmatch(email) is not None


def normalize_name(name: str) -> str:
    """Return a name as stored: without surrounding blanks."""
    return name.strip()


def is_valid_name(name: str) -> bool:
    """Tell whether a normalized name is neither empty nor too long."""
    return 0 < len(name) <= NAME_MAX_LENGTH
