"""Tests of the limits on the attempts to sign in and to sign up."""

from datetime import UTC, datetime, timedelta

import pytest

from fanal.domain.attempts import (
    ATTEMPT_LIMITS,
    DEFAULT_SIGNUPS_PER_HOUR,
    LONGEST_WINDOW,
    MIN_RETRY_DELAY,
    AttemptKind,
    AttemptLimit,
    attempt_limits,
    retry_delay,
)

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the attempt of the tests."""

LIMIT = AttemptLimit(count=5, window=timedelta(minutes=15))
"""Limit of the tests: 5 attempts over 15 minutes."""


def test_sets_a_limit_for_each_kind() -> None:
    assert set(ATTEMPT_LIMITS) == set(AttemptKind)
    assert all(limit.count > 0 for limit in ATTEMPT_LIMITS.values())


def test_keeps_the_limits_of_the_documentation() -> None:
    assert {
        AttemptKind.LOGIN_FAILURE_BY_EMAIL: AttemptLimit(5, timedelta(minutes=15)),
        AttemptKind.LOGIN_FAILURE_BY_IP: AttemptLimit(20, timedelta(minutes=15)),
        AttemptKind.SIGNUP_BY_IP: AttemptLimit(5, timedelta(hours=1)),
        AttemptKind.PASSWORD_RESET_BY_EMAIL: AttemptLimit(3, timedelta(hours=1)),
        AttemptKind.PASSWORD_RESET_BY_IP: AttemptLimit(10, timedelta(hours=1)),
        AttemptKind.ACCESS_REQUEST_BY_USER: AttemptLimit(3, timedelta(days=1)),
        AttemptKind.DEMO_SESSION_BY_IP: AttemptLimit(10, timedelta(hours=1)),
    } == ATTEMPT_LIMITS
    assert timedelta(days=1) == LONGEST_WINDOW


@pytest.mark.parametrize("count", [0, 1, 4])
def test_lets_an_attempt_go_under_the_limit(count: int) -> None:
    oldest = NOW - timedelta(minutes=1) if count else None

    assert retry_delay(limit=LIMIT, count=count, oldest=oldest, now=NOW) is None


def test_lets_an_attempt_go_without_any_before() -> None:
    assert retry_delay(limit=LIMIT, count=0, oldest=None, now=NOW) is None


@pytest.mark.parametrize(
    ("age", "delay"),
    [
        (timedelta(minutes=1), timedelta(minutes=14)),
        (timedelta(minutes=10), timedelta(minutes=5)),
        (timedelta(minutes=14, seconds=59), timedelta(seconds=1)),
    ],
)
def test_waits_until_the_oldest_attempt_leaves_the_window(age: timedelta, delay: timedelta) -> None:
    assert retry_delay(limit=LIMIT, count=5, oldest=NOW - age, now=NOW) == delay


@pytest.mark.parametrize("age", [timedelta(minutes=14, seconds=59, milliseconds=900), LIMIT.window])
def test_never_announces_less_than_the_shortest_wait(age: timedelta) -> None:
    assert retry_delay(limit=LIMIT, count=5, oldest=NOW - age, now=NOW) == MIN_RETRY_DELAY


def test_waits_as_well_over_the_limit() -> None:
    oldest = NOW - timedelta(minutes=5)

    assert retry_delay(limit=LIMIT, count=12, oldest=oldest, now=NOW) == timedelta(minutes=10)


def test_gives_the_limits_of_production_by_default() -> None:
    assert attempt_limits() == ATTEMPT_LIMITS
    assert ATTEMPT_LIMITS[AttemptKind.SIGNUP_BY_IP] == AttemptLimit(5, timedelta(hours=1))
    assert DEFAULT_SIGNUPS_PER_HOUR == 5


@pytest.mark.parametrize("signups_per_hour", [1, 6, 1_000])
def test_changes_only_the_sign_ups_of_an_ip(signups_per_hour: int) -> None:
    limits = attempt_limits(signups_per_hour=signups_per_hour)

    assert limits[AttemptKind.SIGNUP_BY_IP] == AttemptLimit(signups_per_hour, timedelta(hours=1))
    others = {kind: limit for kind, limit in limits.items() if kind is not AttemptKind.SIGNUP_BY_IP}
    assert others == {
        kind: limit
        for kind, limit in ATTEMPT_LIMITS.items()
        if kind is not AttemptKind.SIGNUP_BY_IP
    }


def test_leaves_the_limits_of_production_as_they_are() -> None:
    attempt_limits(signups_per_hour=100)

    assert ATTEMPT_LIMITS[AttemptKind.SIGNUP_BY_IP].count == DEFAULT_SIGNUPS_PER_HOUR


@pytest.mark.parametrize("signups_per_hour", [0, -1])
def test_refuses_a_limit_that_lets_no_sign_up_in(signups_per_hour: int) -> None:
    with pytest.raises(ValueError, match="must be able to sign up"):
        attempt_limits(signups_per_hour=signups_per_hour)
