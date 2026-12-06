"""Tests of the alarm of a developer's machine, which wakes nothing."""

from datetime import UTC, datetime

import pytest

from fanal.adapters.alarm.silent import SilentAlarm

pytestmark = pytest.mark.anyio


async def test_wakes_nothing_and_never_fails() -> None:
    alarm = SilentAlarm()

    await alarm.wake_at([])
    await alarm.wake_at([datetime(2026, 12, 6, 15, 0, tzinfo=UTC), datetime(1970, 1, 1)])
