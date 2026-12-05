"""Tests of the names of the networks and of the status of a social account from the end of its
token."""

from datetime import UTC, datetime, timedelta

import pytest

from fanal.domain.social_accounts import (
    NETWORK_NAMES,
    AccountStatus,
    Network,
    current_status,
    is_token_expired,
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
