"""Tests of the rules of the invitations."""

from datetime import UTC, datetime, timedelta

from fanal.domain.invitations import INVITATION_LIFETIME, is_invitation_open

SENT_AT = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
EXPIRES_AT = SENT_AT + INVITATION_LIFETIME


def test_lasts_seven_days() -> None:
    assert timedelta(days=7) == INVITATION_LIFETIME


def test_stays_open_until_it_expires() -> None:
    last_second = EXPIRES_AT - timedelta(seconds=1)

    assert is_invitation_open(expires_at=EXPIRES_AT, accepted_at=None, now=SENT_AT)
    assert is_invitation_open(expires_at=EXPIRES_AT, accepted_at=None, now=last_second)
    assert not is_invitation_open(expires_at=EXPIRES_AT, accepted_at=None, now=EXPIRES_AT)
    assert not is_invitation_open(
        expires_at=EXPIRES_AT, accepted_at=None, now=EXPIRES_AT + timedelta(seconds=1)
    )


def test_closes_once_accepted() -> None:
    assert not is_invitation_open(expires_at=EXPIRES_AT, accepted_at=SENT_AT, now=SENT_AT)
