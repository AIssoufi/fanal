"""Tests of the names of the networks and of the status of a social account from the end of its
token."""

from datetime import UTC, datetime, timedelta

import pytest

from fanal.domain.social_accounts import (
    NETWORK_NAMES,
    SIGNATURE_MAX_LENGTH,
    SLOTS_MAX_COUNT,
    AccountSettings,
    AccountStatus,
    Network,
    current_status,
    is_token_expired,
    normalize_signature,
    normalize_slots,
    saved_settings,
    settings_of,
    sign,
)

NOW = datetime(2026, 12, 5, 10, 0, tzinfo=UTC)
"""Time of the tests."""


def test_names_every_network_as_the_users_read_it() -> None:
    assert NETWORK_NAMES == {
        Network.FACEBOOK: "Facebook",
        Network.LINKEDIN: "LinkedIn",
        Network.YOUTUBE: "YouTube",
        Network.TIKTOK: "TikTok",
        Network.X: "X",
    }


@pytest.mark.parametrize(
    ("expires_at", "is_expired"),
    [
        (None, False),
        (NOW + timedelta(days=5), False),
        (NOW + timedelta(microseconds=1), False),
        (NOW, True),
        (NOW - timedelta(microseconds=1), True),
        (NOW - timedelta(days=30), True),
    ],
)
def test_a_token_expires_at_its_end_exactly(expires_at: datetime | None, is_expired: bool) -> None:
    assert is_token_expired(expires_at=expires_at, now=NOW) is is_expired


@pytest.mark.parametrize(
    ("status", "expires_at", "expected"),
    [
        (AccountStatus.CONNECTED, None, AccountStatus.CONNECTED),
        (AccountStatus.CONNECTED, NOW + timedelta(days=5), AccountStatus.CONNECTED),
        (AccountStatus.CONNECTED, NOW, AccountStatus.EXPIRED),
        (AccountStatus.EXPIRED, None, AccountStatus.EXPIRED),
        (AccountStatus.EXPIRED, NOW + timedelta(days=60), AccountStatus.EXPIRED),
    ],
)
def test_an_account_is_expired_once_saved_so_or_once_its_token_ended(
    status: AccountStatus, expires_at: datetime | None, expected: AccountStatus
) -> None:
    assert current_status(status=status, expires_at=expires_at, now=NOW) is expected


def test_keeps_a_disconnected_account_disconnected_whatever_its_end() -> None:
    assert (
        current_status(
            status=AccountStatus.DISCONNECTED, expires_at=NOW - timedelta(days=1), now=NOW
        )
        is AccountStatus.DISCONNECTED
    )


def test_sorts_the_slots_as_times_of_the_day_each_once() -> None:
    assert normalize_slots(["18:00", "09:30", "12:00", "09:30"]) == ("09:30", "12:00", "18:00")
    assert normalize_slots([]) == ()


@pytest.mark.parametrize(
    ("signature", "expected"),
    [
        ("  Maison Lumen · #maisonlumen \n", "Maison Lumen · #maisonlumen"),
        ("   ", ""),
        ("", ""),
    ],
)
def test_trims_a_signature(signature: str, expected: str) -> None:
    assert normalize_signature(signature) == expected


def test_reads_the_settings_that_an_account_saved() -> None:
    saved = {
        "slots": ["18:00", "09:30", "12:00"],
        "signature": "Maison Lumen, atelier de luminaires · #maisonlumen",
        "requires_review": True,
    }

    assert settings_of(saved) == AccountSettings(
        slots=("09:30", "12:00", "18:00"),
        signature="Maison Lumen, atelier de luminaires · #maisonlumen",
        requires_review=True,
    )


def test_gives_the_defaults_to_an_account_without_settings() -> None:
    assert settings_of({}) == AccountSettings(slots=(), signature="", requires_review=False)


@pytest.mark.parametrize(
    "saved",
    [
        {"slots": "09:30", "signature": 12, "requires_review": "yes"},
        {"slots": None, "signature": None, "requires_review": None},
        {"slots": {"09:30": True}, "signature": ["a"], "requires_review": 1},
    ],
)
def test_takes_the_defaults_for_malformed_settings(saved: dict[str, object]) -> None:
    assert settings_of(saved) == AccountSettings()


def test_leaves_out_the_slots_that_are_not_times() -> None:
    saved = {"slots": ["09:30", "24:00", "9:30", "12:60", "12:00\n", 930, None, "23:59", "00:00"]}

    assert settings_of(saved).slots == ("00:00", "09:30", "23:59")


def test_keeps_the_first_slots_and_the_start_of_a_signature_beyond_their_limits() -> None:
    slots = [f"{hour:02d}:00" for hour in range(24)]
    saved = {"slots": slots, "signature": "a" * (SIGNATURE_MAX_LENGTH + 5)}

    settings = settings_of(saved)

    assert settings.slots == tuple(slots[:SLOTS_MAX_COUNT])
    assert settings.signature == "a" * SIGNATURE_MAX_LENGTH


def test_saves_settings_as_json_that_reads_back_the_same() -> None:
    settings = AccountSettings(
        slots=("09:30", "18:00"), signature="À bientôt", requires_review=True
    )

    saved = saved_settings(settings)

    assert saved == {"slots": ["09:30", "18:00"], "signature": "À bientôt", "requires_review": True}
    assert settings_of(saved) == settings


@pytest.mark.parametrize(
    ("text", "signed"),
    [
        ("Live jeudi.", "Live jeudi.\n\nMaison Lumen"),
        ("Live jeudi. \t\r\n\n", "Live jeudi.\n\nMaison Lumen"),
        ("  Live\n\njeudi.", "  Live\n\njeudi.\n\nMaison Lumen"),
        ("", "\n\nMaison Lumen"),
    ],
)
def test_signs_a_text_after_a_blank_line_without_its_trailing_blanks(
    text: str, signed: str
) -> None:
    assert sign(text=text, signature="Maison Lumen") == signed


@pytest.mark.parametrize("signature", ["", "   ", "\n\t"])
def test_leaves_a_text_as_it_is_without_a_signature(signature: str) -> None:
    assert sign(text="Live jeudi. \n", signature=signature) == "Live jeudi. \n"
