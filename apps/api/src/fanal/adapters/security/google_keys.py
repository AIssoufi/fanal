"""Public keys that Google signs its OpenID Connect tokens with: those of Cloud Scheduler, which
calls the `/internal` routes, and the identity tokens of a sign-in with Google."""

from datetime import timedelta
from typing import Protocol

import jwt
from cryptography.hazmat.primitives.asymmetric.rsa import RSAPublicKey
from jwt import PyJWKClient

GOOGLE_KEYS_URL = "https://www.googleapis.com/oauth2/v3/certs"
"""Public keys that Google signs its OpenID Connect tokens with, as a JSON Web Key Set."""

GOOGLE_ISSUERS = ["https://accounts.google.com", "accounts.google.com"]
"""Issuers of the tokens of Google: its documentation names both forms."""

SIGNATURE_ALGORITHMS = ["RS256"]
"""Signature of the tokens of Google; a token signed another way, or not at all, is refused."""

KEYS_LIFETIME = timedelta(hours=1)
"""Time the keys of Google are kept before they are fetched again. A token signed by a key not
yet known fetches them at once: Google publishes a new key before signing with it."""

KEYS_TIMEOUT = timedelta(seconds=10)
"""Longest wait for the keys of Google, well within the minute between two runs."""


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
