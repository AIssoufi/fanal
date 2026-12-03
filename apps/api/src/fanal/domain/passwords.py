"""Rules of a password, the same in the API and in the sign-up form of the web app.

The form shows the first three as a checklist: "8 caractères minimum", "un chiffre", "une
majuscule". The digit and the capital letter are those of ASCII, as the regular expressions of
the form test them (`[0-9]`, `[A-Z]`): an accented capital such as "É" counts for neither.
"""

from enum import StrEnum

PASSWORD_MIN_LENGTH = 8
"""Fewest characters of a password."""

PASSWORD_MAX_LENGTH = 256
"""Most characters of a password, so that nobody makes the API hash a huge text."""

ASCII_DIGITS = frozenset("0123456789")
"""Characters that count as a digit."""

ASCII_CAPITALS = frozenset("ABCDEFGHIJKLMNOPQRSTUVWXYZ")
"""Characters that count as a capital letter."""


class PasswordRule(StrEnum):
    """Rule that a password must follow, as the API names it in a validation error."""

    MIN_LENGTH = "min_length"
    """At least `PASSWORD_MIN_LENGTH` characters."""
    DIGIT = "digit"
    """At least one digit."""
    CAPITAL = "capital"
    """At least one capital letter."""
    MAX_LENGTH = "max_length"
    """At most `PASSWORD_MAX_LENGTH` characters."""


def broken_password_rules(password: str) -> list[PasswordRule]:
    """Return the rules that `password` breaks, in the order of `PasswordRule`: none when valid."""
    characters = set(password)
    is_broken = {
        PasswordRule.MIN_LENGTH: len(password) < PASSWORD_MIN_LENGTH,
        PasswordRule.DIGIT: characters.isdisjoint(ASCII_DIGITS),
        PasswordRule.CAPITAL: characters.isdisjoint(ASCII_CAPITALS),
        PasswordRule.MAX_LENGTH: len(password) > PASSWORD_MAX_LENGTH,
    }
    return [rule for rule in PasswordRule if is_broken[rule]]
