"""Minutes at which to wake the dispatcher for jobs due at given times."""

from collections.abc import Collection
from datetime import UTC, datetime, timedelta

WAKE_MARGIN = timedelta(seconds=5)
"""Least time between now and a wake-up. The jobs are committed when the alarm is set, so a
wake-up at least this far ahead always finds them, even one already set for that minute."""

MAX_WAKE_AHEAD = timedelta(days=29)
"""Farthest wake-up: Cloud Tasks takes tasks up to 30 days ahead. A later job gets its wake-up
from a pass of the dispatcher in the hour before its time."""

ONE_MINUTE = timedelta(minutes=1)
"""Step of the wake-ups: one per minute at most, each named after its minute."""


def as_utc(moment: datetime) -> datetime:
    """Return a time in UTC, reading a time without a zone as UTC already, as the database
    stores them."""
    if moment.tzinfo is None:
        return moment.replace(tzinfo=UTC)
    return moment.astimezone(UTC)


def next_whole_minute(moment: datetime) -> datetime:
    """Return the first whole minute at or after a time, in UTC: 14:45:00 stays, 14:45:01 gives
    14:46:00."""
    utc_moment = as_utc(moment)
    floored = utc_moment.replace(second=0, microsecond=0)
    is_whole_minute = floored == utc_moment
    return floored if is_whole_minute else floored + ONE_MINUTE


def wake_minutes(*, due_times: Collection[datetime], now: datetime) -> list[datetime]:
    """Return the minutes at which to wake the dispatcher, in UTC, sorted and each once: for
    each due time, the first whole minute once it has come and at least `WAKE_MARGIN` from now.
    The minutes past `MAX_WAKE_AHEAD` are left out.

    Example:
        With `now` at 14:45:58, jobs due at 14:30, 14:46:20 and 14:46:40 give 14:47:00 alone.
    """
    earliest = as_utc(now) + WAKE_MARGIN
    latest = as_utc(now) + MAX_WAKE_AHEAD
    minutes = {next_whole_minute(max(as_utc(due_time), earliest)) for due_time in due_times}
    return sorted(minute for minute in minutes if minute <= latest)
