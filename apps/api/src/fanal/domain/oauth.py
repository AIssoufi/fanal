"""Rules of OAuth 2.0 with PKCE (RFC 7636): the connection of a social account, and the sign-in
with Google."""

import base64
import hashlib
from datetime import timedelta

ACCESS_DENIED = "access_denied"
"""Error that a provider sends back when the user refused (RFC 6749, section 4.1.2.1)."""

CODE_CHALLENGE_METHOD = "S256"
"""Method of the PKCE challenge: the SHA-256 of the verifier, the only one that Fanal sends."""

CONNECTION_LIFETIME = timedelta(minutes=10)
"""Time that a connection has to come back from the network once started."""

SIGN_IN_LIFETIME = timedelta(minutes=10)
"""Time that a sign-in with Google has to come back from Google once started."""

SIGN_UP_LIFETIME = timedelta(minutes=30)
"""Time that the step of a sign-up with Google has to create the account once Google verified
the address: long enough to read the terms, short enough that a forgotten tab expires."""

DELETION_PROOF_LIFETIME = timedelta(minutes=5)
"""Time that a user has to delete their account once Google proved who they are."""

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
