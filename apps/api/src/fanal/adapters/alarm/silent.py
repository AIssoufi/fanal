"""Alarm of a developer's machine, of the tests and of the CI, which wakes nothing."""

from collections.abc import Collection
from datetime import datetime


class SilentAlarm:
    """Sets no wake-up: on a developer's machine, `uv run fanal dispatch` or a call of
    `POST /internal/dispatch` runs the due jobs."""

    async def wake_at(self, due_times: Collection[datetime]) -> None:
        """Do nothing."""
