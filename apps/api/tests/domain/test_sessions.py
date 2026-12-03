"""Tests of the lifetimes of the sessions and of their tokens."""

from datetime import timedelta

import pytest

from fanal.domain.sessions import (
    ACCESS_TOKEN_LIFETIME,
    BROWSER_SESSION_LIFETIME,
    PERSISTENT_SESSION_LIFETIME,
    session_lifetime,
)


@pytest.mark.parametrize(
    ("persistent", "lifetime"),
    [(True, timedelta(days=30)), (False, timedelta(hours=12))],
)
def test_lasts_longer_when_the_user_stays_signed_in(persistent: bool, lifetime: timedelta) -> None:
    assert session_lifetime(persistent=persistent) == lifetime


def test_keeps_the_access_token_shorter_than_any_session() -> None:
    assert timedelta(minutes=15) == ACCESS_TOKEN_LIFETIME
    assert ACCESS_TOKEN_LIFETIME < BROWSER_SESSION_LIFETIME < PERSISTENT_SESSION_LIFETIME
