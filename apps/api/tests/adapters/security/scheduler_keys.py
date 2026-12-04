"""Keys and tokens of a Google of the tests: RSA keys drawn once, the tokens that Cloud Scheduler
would send, and a key set that finds their keys without the network; and the shared secret that
lets a developer call the `/internal` routes."""

import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime, timedelta
from functools import cache
from typing import Any

import jwt
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.asymmetric.rsa import RSAPrivateKey, RSAPublicKey
from jwt import PyJWKClientConnectionError, PyJWKClientError

INTERNAL_SECRET = "d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f7a8b9c0d1e2f3a4b5c6d7e8f9a0b1c2d"  # noqa: S105 (secret of the tests)
"""Shared secret of a developer's machine, as `INTERNAL_SECRET` gives it."""

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the clock of the tests: Thursday 3 December 2026, 10 a.m. in Paris."""

AUDIENCE = "https://api.fanal.test"
"""Audience that the jobs of Cloud Scheduler give their tokens."""

SERVICE_ACCOUNT = "fanal-scheduler@fanal-demo.iam.gserviceaccount.com"
"""Service account that Cloud Scheduler calls as."""

KEY_ID = "google-key-1"
"""Id of the key of Google that signs the tokens, in their header."""

TOKEN_LIFETIME = timedelta(hours=1)
"""Lifetime of the tokens of Google."""

KEY_SIZE = 2048
"""Size of the RSA keys, as those of Google."""

PUBLIC_EXPONENT = 65537
"""Public exponent of the RSA keys, the usual one."""


@cache
def google_key() -> RSAPrivateKey:
    """Return the private key of the Google of the tests, drawn once per run."""
    return rsa.generate_private_key(public_exponent=PUBLIC_EXPONENT, key_size=KEY_SIZE)


@cache
def other_key() -> RSAPrivateKey:
    """Return a private key that Google does not hold."""
    return rsa.generate_private_key(public_exponent=PUBLIC_EXPONENT, key_size=KEY_SIZE)


def scheduler_claims(**changes: Any) -> dict[str, Any]:
    """Return the claims of a token of Cloud Scheduler issued at `NOW`, with some changed."""
    claims: dict[str, Any] = {
        "iss": "https://accounts.google.com",
        "aud": AUDIENCE,
        "sub": "104857600000000000000",
        "email": SERVICE_ACCOUNT,
        "email_verified": True,
        "iat": int(NOW.timestamp()),
        "exp": int((NOW + TOKEN_LIFETIME).timestamp()),
    }
    return {**claims, **changes}


def sign(
    claims: dict[str, Any],
    *,
    key: RSAPrivateKey | str | None = None,
    key_id: str = KEY_ID,
    algorithm: str = "RS256",
) -> str:
    """Return a token of these claims, signed by the key of Google unless told otherwise."""
    signing_key = google_key() if key is None else key
    return jwt.encode(claims, signing_key, algorithm=algorithm, headers={"kid": key_id})


def scheduler_token(**changes: Any) -> str:
    """Return a token of Cloud Scheduler signed by Google, with some claims changed."""
    return sign(scheduler_claims(**changes))


@dataclass
class FakeSigningKeys:
    """Key set of the Google of the tests, which counts its calls and can be out of reach."""

    keys: dict[str, RSAPublicKey] = field(
        default_factory=lambda: {KEY_ID: google_key().public_key()}
    )
    unreachable: bool = False
    calls: list[str] = field(default_factory=list)

    def key_for(self, token: str) -> RSAPublicKey:
        self.calls.append(token)
        if self.unreachable:
            raise PyJWKClientConnectionError("Google did not answer.")
        key_id = jwt.get_unverified_header(token).get("kid")
        key = self.keys.get(str(key_id))
        if key is None:
            raise PyJWKClientError(f"No key of Google has the id {key_id}.")
        return key


def unknown_key_id() -> str:
    """Return the id of a key that Google never published."""
    return f"unknown-{uuid.uuid4()}"
