"""Tests of the rules of an e-mail address, of a name and of a time zone."""

from zoneinfo import ZoneInfo

import pytest

from fanal.domain.users import (
    DEFAULT_TIME_ZONE,
    EMAIL_MAX_LENGTH,
    NAME_MAX_LENGTH,
    TIME_ZONE_MAX_LENGTH,
    is_complete_email,
    is_known_time_zone,
    is_valid_name,
    normalize_email,
    normalize_name,
    zone_of,
)


@pytest.mark.parametrize(
    ("email", "normalized"),
    [
        ("camille@maisonlumen.fr", "camille@maisonlumen.fr"),
        ("Camille@MaisonLumen.FR", "camille@maisonlumen.fr"),
        ("  camille@maisonlumen.fr\t\n", "camille@maisonlumen.fr"),
        ("", ""),
    ],
)
def test_normalizes_an_address(email: str, normalized: str) -> None:
    assert normalize_email(email) == normalized


@pytest.mark.parametrize(
    "email",
    [
        "camille@maisonlumen.fr",
        "c@m.io",
        "camille.roux+fanal@mail.maisonlumen.fr",
        "a@b.c.d",
        "x" * (EMAIL_MAX_LENGTH - len("@a.fr")) + "@a.fr",  # exactly the maximum length
    ],
)
def test_accepts_a_complete_address(email: str) -> None:
    assert is_complete_email(email)


@pytest.mark.parametrize(
    "email",
    [
        "",
        "camille",
        "camille@maisonlumen",  # the example of the mockup: no dot in the domain
        "@maisonlumen.fr",
        "camille@.fr",
        "camille@maisonlumen.",
        "camille maison@lumen.fr",
        "camille@@maisonlumen.fr",
        "camille@maison@lumen.fr",
        "x" * (EMAIL_MAX_LENGTH - len("@a.fr") + 1) + "@a.fr",  # one character too long
    ],
)
def test_refuses_an_incomplete_address(email: str) -> None:
    assert not is_complete_email(email)


@pytest.mark.parametrize(
    ("name", "normalized"),
    [("Camille Roux", "Camille Roux"), ("  Maison Lumen ", "Maison Lumen"), ("   ", "")],
)
def test_normalizes_a_name(name: str, normalized: str) -> None:
    assert normalize_name(name) == normalized


@pytest.mark.parametrize("name", ["C", "Maison Lumen", "x" * NAME_MAX_LENGTH])
def test_accepts_a_name(name: str) -> None:
    assert is_valid_name(name)


@pytest.mark.parametrize("name", ["", "x" * (NAME_MAX_LENGTH + 1)])
def test_refuses_an_empty_or_too_long_name(name: str) -> None:
    assert not is_valid_name(name)


@pytest.mark.parametrize(
    "name", ["Europe/Paris", "Indian/Comoro", "America/Montreal", "UTC", "Pacific/Chatham"]
)
def test_knows_the_iana_time_zones(name: str) -> None:
    assert is_known_time_zone(name)


@pytest.mark.parametrize(
    "name",
    [
        "",
        "europe/paris",
        "Europe/Lumen",
        "Paris",
        "UTC+1",
        "../etc/passwd",
        " Europe/Paris",
        "Europe/" + "x" * TIME_ZONE_MAX_LENGTH,
    ],
)
def test_refuses_any_other_time_zone(name: str) -> None:
    assert not is_known_time_zone(name)


def test_gives_the_time_zone_of_a_known_name() -> None:
    assert zone_of("America/New_York") == ZoneInfo("America/New_York")


@pytest.mark.parametrize(
    "name",
    [None, "", "Mars/Olympus", "europe/paris", "Europe/Paris ", "x" * (TIME_ZONE_MAX_LENGTH + 1)],
)
def test_falls_back_on_paris_without_a_known_name(name: str | None) -> None:
    assert zone_of(name) == ZoneInfo(DEFAULT_TIME_ZONE)
    assert DEFAULT_TIME_ZONE == "Europe/Paris"
