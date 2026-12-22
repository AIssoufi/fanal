"""Heartbeat of a developer's machine, of the tests and of the CI, which signals nothing."""


class SilentHeartbeat:
    """Signals nothing: only the reset of production is watched."""

    async def beat(self) -> None:
        """Do nothing."""
