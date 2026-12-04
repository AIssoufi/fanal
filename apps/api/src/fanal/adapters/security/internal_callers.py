"""Callers of the `/internal` routes: Cloud Scheduler, with an OpenID Connect token that Google
signs for its service account, or a developer, with the shared secret of their machine.

Both come in `Authorization: Bearer`. Any Google account can get a token for any audience, so a
token counts only once it names the service account of Cloud Scheduler, verified by Google.
"""

import hmac
import logging
from datetime import datetime, timedelta
from typing import Protocol

import anyio
import jwt
from cryptography.hazmat.primitives.asymmetric.rsa import RSAPublicKey
from jwt import PyJWKClient, PyJWKClientConnectionError

logger = logging.getLogger(__name__)

GOOGLE_KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs"
"""Public keys that Google signs its OpenID Connect tokens with, as a JSON Web Key Set."""

GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"]
"""Issuers of the tokens of Google: its documentation names both forms."""

SIGNATURE_ALGORITHMS = ["RS256"]
"""Signature of the tokens of Google; a token signed another way, or not at all, is refused."""

REQUIRED_CLAIMS = ["iss", "aud", "exp", "email"]
"""Claims that a token of Cloud Scheduler must hold."""

KEYS_LIFETIME = timedelta(hours=1)
"""Time the keys of Google are kept before they are fetched again. A token signed by a key not
yet known fetches them at once: Google publishes a new key before signing with it."""

KEYS_TIMEOUT = timedelta(seconds=10)
"""Longest wait for the keys of Google, well within the minute between two runs."""


class SchedulerKeysUnavailableError(Exception):
    """The keys of Google could not be fetched: no token can be checked until they can."""


class SigningKeys(Protocol):
    """Finds the public key that signed a token."""

    def key_for(self, token: str) -> RSAPublicKey:
        """Return the key named by the header of a token.

        Raises:
            jwt.PyJWTError: When the token is malformed or names no known key;
                `PyJWKClientConnectionError` when the keys cannot be fetched.
        """
        ...


class GoogleSigningKeys:
    """The public keys of Google, fetched at the first token and kept for `KEYS_LIFETIME`."""

    def __init__(self, *, url: str = GOOGLE_KEYS_URL) -> None:
        """Read the keys at `url`, the address of Google but in the tests."""
        self._client = PyJWKClient(
            url,
            lifespan=int(KEYS_LIFETIME.total_seconds()),
            timeout=int(KEYS_TIMEOUT.total_seconds()),
        )

    def key_for(self, token: str) -> RSAPublicKey:
        """Return the key named by the header of a token, fetching the keys when needed.

        Raises:
            jwt.PyJWTError: When the token is malformed or names no key of Google;
                `PyJWKClientConnectionError` when the keys cannot be fetched.
        """
        key = self._client.get_signing_key_from_jwt(token).key
        if not isinstance(key, RSAPublicKey):
            raise jwt.InvalidKeyError("Google signs its tokens with RSA keys.")
        return key


class SchedulerTokens:
    """Checks the OpenID Connect tokens of Cloud Scheduler."""

    def __init__(self, *, audience: str, service_account: str, keys: SigningKeys) -> None:
        """Accept the tokens for `audience`, signed by Google for `service_account`.

        Args:
            audience: Audience that the jobs of Cloud Scheduler give their tokens.
            service_account: E-mail of the service account that Cloud Scheduler calls as.
            keys: Public keys of Google.
        """
        self._audience = audience
        self._service_account = service_account
        self._keys = keys

    async def accepts(self, token: str, *, now: datetime) -> bool:
        """Tell whether a token comes from Cloud Scheduler and is still valid at `now`.

        The expiry is checked against `now`, the time of the clock of the API, so that the
        tests can move it.

        Raises:
            SchedulerKeysUnavailableError: When the keys of Google cannot be fetched.
        """
        try:
            # Fetching the keys blocks: it runs in a thread, away from the other requests.
            key = await anyio.to_thread.run_sync(self._keys.key_for, token)
        except PyJWKClientConnectionError as error:
            raise SchedulerKeysUnavailableError(str(error)) from error
        except jwt.PyJWTError as error:
            logger.warning("A token of an unknown signer called an internal route: %s", error)
            return False
        try:
            claims = jwt.decode(
                token,
                key,
                algorithms=SIGNATURE_ALGORITHMS,
                audience=self._audience,
                issuer=GOOGLE_ISSUERS,
                options={
                    "verify_exp": False,
                    "verify_iat": False,
                    "verify_nbf": False,
                    "require": REQUIRED_CLAIMS,
                },
            )
            expires_at = int(claims["exp"])
        except (jwt.InvalidTokenError, TypeError, ValueError) as error:
            logger.warning("An invalid token called an internal route: %s", error)
            return False
        is_current = expires_at > now.timestamp()
        is_scheduler = claims["email"] == self._service_account
        is_verified = claims.get("email_verified") is True
        return is_current and is_scheduler and is_verified


class InternalCallers:
    """Tells whether the bearer token of a request lets it call the `/internal` routes."""

    def __init__(self, *, secret: str | None, scheduler: SchedulerTokens | None) -> None:
        """Accept the shared secret of a developer's machine, the tokens of Cloud Scheduler, or
        nothing when neither is set.

        Args:
            secret: Shared secret of `INTERNAL_SECRET`; none in production.
            scheduler: Checks the tokens of Cloud Scheduler; none on a developer's machine.
        """
        self._secret = secret.encode() if secret is not None else None
        self._scheduler = scheduler

    async def accepts(self, token: str, *, now: datetime) -> bool:
        """Tell whether a bearer token is the shared secret or a valid token of Cloud Scheduler.

        The secret is compared in constant time, so that the time of an answer tells nothing
        of it.

        Raises:
            SchedulerKeysUnavailableError: When the keys of Google cannot be fetched.
        """
        is_secret = self._secret is not None and hmac.compare_digest(token.encode(), self._secret)
        if is_secret:
            return True
        if self._scheduler is None:
            return False
        return await self._scheduler.accepts(token, now=now)
