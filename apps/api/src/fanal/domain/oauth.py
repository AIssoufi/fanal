"""Rules of the OAuth 2.0 connection of a social account, with PKCE (RFC 7636)."""

import base64
import hashlib
from datetime import timedelta

CODE_CHALLENGE_METHOD = "S256"
"""Method of the PKCE challenge: the SHA-256 of the verifier, the only one that Fanal sends."""

CONNECTION_LIFETIME = timedelta(minutes=10)
"""Time that a connection has to come back from the network once started."""

VERIFIER_BYTES = 64
"""Random bytes of a PKCE verifier: 86 characters once encoded, within the 43 to 128 of RFC
7636."""


def code_challenge_of(verifier: str) -> str:
    """Return the S256 challenge of a PKCE verifier: its SHA-256, in base64url without padding.

    The network keeps the challenge from the authorization; the code is worth a token only with the
    verifier that hashes to it.
    """
    digest = hashlib.sha256(verifier.encode("ascii")).digest()
    return base64.urlsafe_b64encode(digest).rstrip(b"=").decode("ascii")
