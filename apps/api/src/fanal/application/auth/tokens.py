"""Random tokens that the API hands out, such as refresh tokens and password reset links, and the
hashes that the database keeps of them."""

import hashlib
import secrets

TOKEN_BYTES = 32
"""Random bytes of a token: 256 bits, which no one can guess."""


def draw_token() -> str:
    """Return a new random token, safe in a cookie and in an address."""
    return secrets.token_urlsafe(TOKEN_BYTES)


def hash_token(token: str) -> str:
    """Return the SHA-256 of a token, in hexadecimal, as the database stores it.

    A fast hash is enough: the token is random and long, unlike a password.
    """
    return hashlib.sha256(token.encode()).hexdigest()
