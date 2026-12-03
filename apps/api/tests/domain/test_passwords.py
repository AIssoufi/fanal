"""Tests of the rules of a password, which the sign-up form shows as a checklist."""

import pytest

from fanal.domain.passwords import (
    PASSWORD_MAX_LENGTH,
    PASSWORD_MIN_LENGTH,
    PasswordRule,
    broken_password_rules,
)


@pytest.mark.parametrize(
    "password",
    [
        "Lanterne2026",
        "A1bcdefg",  # exactly the minimum length
        "A1" + "x" * (PASSWORD_MAX_LENGTH - 2),  # exactly the maximum length
        "1234567Z",
        "Phare à 3 feux",  # spaces and accents are allowed
        "  Phare9  ",  # surrounding blanks are part of the password
    ],
)
def test_accepts_a_password_that_follows_every_rule(password: str) -> None:
    assert broken_password_rules(password) == []


@pytest.mark.parametrize(
    ("password", "broken"),
    [
        ("Phare1", [PasswordRule.MIN_LENGTH]),
        ("A1bcdef", [PasswordRule.MIN_LENGTH]),  # one character short
        ("lanterne2026", [PasswordRule.CAPITAL]),
        ("Lanterne", [PasswordRule.DIGIT]),
        ("lanterne", [PasswordRule.DIGIT, PasswordRule.CAPITAL]),  # the password of the mockup
        ("", [PasswordRule.MIN_LENGTH, PasswordRule.DIGIT, PasswordRule.CAPITAL]),
        ("        ", [PasswordRule.DIGIT, PasswordRule.CAPITAL]),
        ("A1" + "x" * (PASSWORD_MAX_LENGTH - 1), [PasswordRule.MAX_LENGTH]),
    ],
)
def test_lists_the_broken_rules_in_order(password: str, broken: list[PasswordRule]) -> None:
    assert broken_password_rules(password) == broken


@pytest.mark.parametrize(
    "password",
    [
        "Éclairage1",  # an accented capital is not a capital of A to Z
        "Ålesund 2026",
    ],
)
def test_counts_only_the_capitals_of_ascii(password: str) -> None:
    assert PasswordRule.CAPITAL in broken_password_rules(password)


@pytest.mark.parametrize("digit", ["٣", "³", "①"])  # Arabic-Indic three, superscript, circled
def test_counts_only_the_digits_of_ascii(digit: str) -> None:
    assert broken_password_rules(f"Lanterne{digit}") == [PasswordRule.DIGIT]


def test_keeps_the_limits_of_the_form() -> None:
    assert (PASSWORD_MIN_LENGTH, PASSWORD_MAX_LENGTH) == (8, 256)
