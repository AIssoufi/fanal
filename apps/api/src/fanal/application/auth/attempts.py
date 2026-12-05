"""Checking and counting the attempts of the use cases against the limits of the domain."""

import hashlib
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import datetime

from fanal.application.auth.errors import TooManyAttemptsError
from fanal.application.auth.ports import AttemptLog
from fanal.domain.attempts import (
    ATTEMPT_LIMITS,
    LONGEST_WINDOW,
    AttemptKind,
    AttemptLimit,
    retry_delay,
)


@dataclass(frozen=True)
class AttemptKey:
    """One kind of attempt, counted for one key: an e-mail or an IP address."""

    kind: AttemptKind
    value: str

    @property
    def key_hash(self) -> str:
        """SHA-256 of the key, which the log stores instead of the address itself."""
        return hash_attempt_key(self.value)


def hash_attempt_key(value: str) -> str:
    """Return the SHA-256 of a key, in hexadecimal."""
    return hashlib.sha256(value.encode()).hexdigest()


async def ensure_attempts_allowed(
    *,
    log: AttemptLog,
    keys: Sequence[AttemptKey],
    now: datetime,
    limits: Mapping[AttemptKind, AttemptLimit] = ATTEMPT_LIMITS,
) -> None:
    """Let the attempt go when no key has reached its limit.

    Args:
        log: Attempts made so far.
        keys: Kinds of attempt and keys that the new attempt counts for.
        now: Time of the new attempt.
        limits: Limit of each kind, those of the settings in the services of the use cases.

    Raises:
        TooManyAttemptsError: With the longest wait among the keys over their limit.
    """
    delays = []
    for key in keys:
        limit = limits[key.kind]
        summary = await log.summarize(
            kind=key.kind, key_hash=key.key_hash, since=now - limit.window
        )
        delay = retry_delay(limit=limit, count=summary.count, oldest=summary.oldest, now=now)
        if delay is not None:
            delays.append(delay)
    if delays:
        raise TooManyAttemptsError(max(delays))


async def record_attempts(*, log: AttemptLog, keys: Sequence[AttemptKey], now: datetime) -> None:
    """Count one attempt for each key, and forget those that no limit counts any more."""
    await log.forget_before(now - LONGEST_WINDOW)
    for key in keys:
        await log.record(kind=key.kind, key_hash=key.key_hash, now=now)
