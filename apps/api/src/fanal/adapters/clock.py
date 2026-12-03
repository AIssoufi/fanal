"""Clock of the API: the time of the machine, in UTC."""

from datetime import UTC, datetime


class SystemClock:
    """Current time of the machine, in UTC."""

    def now(self) -> datetime:
        """Return the current time, in UTC."""
        return datetime.now(UTC)
