"""Tests of the minutes at which the dispatcher wakes for given due times."""

from datetime import UTC, datetime, timedelta, timezone

import pytest

from fanal.adapters.alarm.minutes import (
    MAX_WAKE_AHEAD,
    as_utc,
    next_whole_minute,
    wake_minutes,
)

NOW = datetime(2026, 12, 6, 14, 45, 58, tzinfo=UTC)
"""A time some seconds before a whole minute."""

PARIS_WINTER = timezone(timedelta(hours=1))
"""Offset of Paris in December."""


@pytest.mark.parametrize(
    ("moment", "expected"),
    [
        (datetime(2026, 12, 6, 14, 45, tzinfo=UTC), datetime(2026, 12, 6, 14, 45, tzinfo=UTC)),
        (
            datetime(2026, 12, 6, 14, 45, 0, 1, tzinfo=UTC),
            datetime(2026, 12, 6, 14, 46, tzinfo=UTC),
        ),
        (datetime(2026, 12, 6, 14, 45, 59, tzinfo=UTC), datetime(2026, 12, 6, 14, 46, tzinfo=UTC)),
        (datetime(2026, 12, 31, 23, 59, 30, tzinfo=UTC), datetime(2027, 1, 1, 0, 0, tzinfo=UTC)),
        (
            datetime(2026, 12, 6, 15, 45, 30, tzinfo=PARIS_WINTER),
            datetime(2026, 12, 6, 14, 46, tzinfo=UTC),
        ),
        (datetime(2026, 12, 6, 14, 45, 30), datetime(2026, 12, 6, 14, 46, tzinfo=UTC)),
    ],
)
def test_rounds_up_to_the_next_whole_minute_in_utc(moment: datetime, expected: datetime) -> None:
    rounded = next_whole_minute(moment)

    assert rounded == expected
    assert rounded.tzinfo == UTC


def test_reads_a_time_without_a_zone_as_utc() -> None:
    assert as_utc(datetime(2026, 12, 6, 14, 45)) == datetime(2026, 12, 6, 14, 45, tzinfo=UTC)


def test_wakes_once_for_the_jobs_of_one_minute() -> None:
    due_times = [
        datetime(2026, 12, 6, 14, 46, 20, tzinfo=UTC),
        datetime(2026, 12, 6, 14, 46, 40, tzinfo=UTC),
        datetime(2026, 12, 6, 14, 47, tzinfo=UTC),
    ]

    assert wake_minutes(due_times=due_times, now=NOW) == [datetime(2026, 12, 6, 14, 47, tzinfo=UTC)]


def test_wakes_at_the_next_minute_for_a_job_already_due() -> None:
    past = [datetime(2026, 12, 6, 14, 30, tzinfo=UTC), datetime(2026, 12, 1, tzinfo=UTC)]

    assert wake_minutes(due_times=past, now=NOW) == [datetime(2026, 12, 6, 14, 47, tzinfo=UTC)]


def test_leaves_a_margin_before_a_minute_about_to_come() -> None:
    now = datetime(2026, 12, 6, 14, 45, 56, tzinfo=UTC)

    minutes = wake_minutes(due_times=[datetime(2026, 12, 6, 14, 46, tzinfo=UTC)], now=now)

    assert minutes == [datetime(2026, 12, 6, 14, 47, tzinfo=UTC)]


def test_keeps_a_minute_just_past_the_margin() -> None:
    now = datetime(2026, 12, 6, 14, 45, 55, tzinfo=UTC)

    minutes = wake_minutes(due_times=[datetime(2026, 12, 6, 14, 46, tzinfo=UTC)], now=now)

    assert minutes == [datetime(2026, 12, 6, 14, 46, tzinfo=UTC)]


def test_sorts_the_minutes_of_several_jobs() -> None:
    due_times = [
        datetime(2026, 12, 7, 9, 30, tzinfo=UTC),
        datetime(2026, 12, 6, 15, 0, tzinfo=UTC),
        datetime(2026, 12, 6, 16, 0, 1, tzinfo=PARIS_WINTER),
    ]

    assert wake_minutes(due_times=due_times, now=NOW) == [
        datetime(2026, 12, 6, 15, 0, tzinfo=UTC),
        datetime(2026, 12, 6, 15, 1, tzinfo=UTC),
        datetime(2026, 12, 7, 9, 30, tzinfo=UTC),
    ]


def test_leaves_out_the_jobs_beyond_the_reach_of_cloud_tasks() -> None:
    last = (NOW + MAX_WAKE_AHEAD).replace(second=0)
    due_times = [last, last + timedelta(minutes=1), NOW + timedelta(days=60)]

    assert wake_minutes(due_times=due_times, now=NOW) == [last]


def test_wakes_for_nothing_without_jobs() -> None:
    assert wake_minutes(due_times=[], now=NOW) == []
