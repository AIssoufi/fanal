"""Seal of a sign-in with Google on its way: a JWT signed with a key of its own, derived from the
secret of the API, which the cookie of the browser carries until Google sends it back."""

import hmac
from datetime import UTC, datetime

import jwt

from fanal.application.auth.ports import PendingGoogleSignIn

SEAL_PURPOSE = b"fanal google sign-in"
"""Purpose that derives the key of the seals from the secret, apart from the access tokens."""

SEAL_ALGORITHM = "HS256"
"""Signature of the seals."""

SEALED_CLAIMS = ["state", "nonce", "verifier", "persistent", "return_path", "exp"]
"""Claims that a seal must hold."""


class JwtSignInSeal:
    """Seals the pending sign-ins with a key derived from the secret of the API.

    The seal is signed, not encrypted: the browser that keeps it may read its nonce and its PKCE
    verifier, which are worth nothing without the code that Google gives that same browser.
    """

    def __init__(self, *, secret: str) -> None:
        """Derive the key of the seals from the secret of the API (`JWT_SECRET`)."""
        self._key = hmac.new(secret.encode(), SEAL_PURPOSE, "sha256").hexdigest()

    def seal(self, pending: PendingGoogleSignIn) -> str:
        """Return the pending sign-in as a JWT, which expires with it."""
        claims = {
            "state": pending.state,
            "nonce": pending.nonce,
            "verifier": pending.code_verifier,
            "persistent": pending.persistent,
            "return_path": pending.return_path,
            "exp": int(pending.expires_at.timestamp()),
        }
        return jwt.encode(claims, self._key, algorithm=SEAL_ALGORITHM)

    def unseal(self, value: str, *, now: datetime) -> PendingGoogleSignIn | None:
        """Return the pending sign-in of a seal, or none when it was changed, signed with another
        key, malformed, or expired at `now`, the time of the clock of the API."""
        try:
            claims = jwt.decode(
                value,
                self._key,
                algorithms=[SEAL_ALGORITHM],
                options={"verify_exp": False, "require": SEALED_CLAIMS},
            )
        except jwt.PyJWTError:
            return None
        texts = [claims[name] for name in ("state", "nonce", "verifier", "return_path")]
        has_valid_types = (
            all(isinstance(text, str) for text in texts)
            and isinstance(claims["persistent"], bool)
            and isinstance(claims["exp"], int)
        )
        if not has_valid_types:
            return None
        expires_at = datetime.fromtimestamp(claims["exp"], tz=UTC)
        if expires_at <= now:
            return None
        return PendingGoogleSignIn(
            state=claims["state"],
            nonce=claims["nonce"],
            code_verifier=claims["verifier"],
            persistent=claims["persistent"],
            return_path=claims["return_path"],
            expires_at=expires_at,
        )
