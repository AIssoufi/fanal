"""Password hashing with Argon2id, the winner of the Password Hashing Competition."""

import secrets
from collections.abc import Callable

import anyio
from argon2 import Parameters
from argon2 import PasswordHasher as Argon2Hasher
from argon2.exceptions import InvalidHashError, VerificationError
from argon2.profiles import RFC_9106_LOW_MEMORY

DEFAULT_PARAMETERS = RFC_9106_LOW_MEMORY
"""Second recommendation of RFC 9106: 3 passes over 64 MiB, 4 lanes. The first one takes 2 GiB,
more than a Cloud Run instance of Fanal has (512 MiB)."""

HASH_CONCURRENCY = 2
"""Hashes computed at once by one process: each takes 64 MiB, so a burst of sign-ins waits
rather than exhausting the memory of the instance."""

DUMMY_PASSWORD_BYTES = 16
"""Random bytes of the password of the dummy hash, which an unknown address is checked against."""


class Argon2PasswordHasher:
    """Hashes and checks passwords with Argon2id, in worker threads.

    A hash takes a fraction of a second of CPU: it runs outside the event loop, so that the
    other requests go on meanwhile.
    """

    def __init__(self, parameters: Parameters = DEFAULT_PARAMETERS) -> None:
        """Set the cost of the new hashes; the tests pass the cheapest one."""
        self._hasher = Argon2Hasher.from_parameters(parameters)
        self._dummy_hash: str | None = None
        self._limiter: anyio.CapacityLimiter | None = None

    async def hash(self, password: str) -> str:
        """Return the Argon2id hash of `password`, with a random salt."""
        return await self._run(self._hasher.hash, password)

    async def verify(self, *, password_hash: str | None, password: str) -> bool:
        """Tell whether `password` matches `password_hash`; an unreadable hash matches nothing.

        Without a hash, it checks the password against a dummy one, so that an unknown address
        takes as long to refuse as a wrong password.
        """
        target = password_hash or await self._get_dummy_hash()
        try:
            await self._run(self._hasher.verify, target, password)
        except (VerificationError, InvalidHashError):
            return False
        return password_hash is not None

    def needs_rehash(self, password_hash: str) -> bool:
        """Tell whether a hash was made with other settings than the current ones."""
        try:
            return self._hasher.check_needs_rehash(password_hash)
        except InvalidHashError:
            return True

    async def _get_dummy_hash(self) -> str:
        """Return the hash of a random password, which nobody knows, computed on first use."""
        if self._dummy_hash is None:
            self._dummy_hash = await self.hash(secrets.token_urlsafe(DUMMY_PASSWORD_BYTES))
        return self._dummy_hash

    async def _run[*Args, Result](
        self, function: Callable[[*Args], Result], *args: *Args
    ) -> Result:
        """Run a hashing function in a worker thread, at most `HASH_CONCURRENCY` at once."""
        if self._limiter is None:
            self._limiter = anyio.CapacityLimiter(HASH_CONCURRENCY)
        return await anyio.to_thread.run_sync(function, *args, limiter=self._limiter)
