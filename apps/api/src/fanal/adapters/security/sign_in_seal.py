"""Seals of a sign-in with Google: JWTs signed with keys of their own, derived from the secret of
the API, which the cookies of the browser carry. One keeps the sign-in on its way until Google
sends the browser back; the other keeps an address that Google verified without an account until
the step of the sign-up creates it."""

import hmac
import uuid
from datetime import UTC, datetime

import jwt

from fanal.application.auth.ports import PendingGoogleSignIn, PendingGoogleSignUp

SEAL_PURPOSE = b"fanal google sign-in"
"""Purpose that derives the key of the seals from the secret, apart from the access tokens."""

SIGN_UP_SEAL_PURPOSE = b"fanal google sign-up"
"""Purpose that derives the key of the seals of a sign-up, apart from those of a sign-in: a seal of
one is never read as the other."""

SEAL_ALGORITHM = "HS256"
"""Signature of the seals."""

SEALED_CLAIMS = ["state", "nonce", "verifier", "persistent", "return_path", "exp"]
"""Claims that a seal must hold; it holds an `email` only when the sign-in expects one account, and
a `deleting_user_id` only when the user proves who they are before they delete theirs."""

SIGN_UP_SEALED_CLAIMS = ["email", "persistent", "exp"]
"""Claims that a seal of a sign-up must hold; it holds a `name` only when Google gave one."""


def derive_key(*, secret: str, purpose: bytes) -> str:
    """Return the key of the seals of one purpose, derived from the secret of the API
    (`JWT_SECRET`)."""
    return hmac.new(secret.encode(), purpose, "sha256").hexdigest()


def is_uuid(value: object) -> bool:
    """Tell whether a claim holds the id of a user, as text."""
    if not isinstance(value, str):
        return False
    try:
        uuid.UUID(value)
    except ValueError:
        return False
    return True


class JwtSignInSeal:
    """Seals the pending sign-ins with a key derived from the secret of the API.

    The seal is signed, not encrypted: the browser that keeps it may read its nonce and its PKCE
    verifier, which are worth nothing without the code that Google gives that same browser.
    """

    def __init__(self, *, secret: str) -> None:
        """Derive the key of the seals from the secret of the API (`JWT_SECRET`)."""
        self._key = derive_key(secret=secret, purpose=SEAL_PURPOSE)

    def seal(self, pending: PendingGoogleSignIn) -> str:
        """Return the pending sign-in as a JWT, which expires with it."""
        claims: dict[str, object] = {
            "state": pending.state,
            "nonce": pending.nonce,
            "verifier": pending.code_verifier,
            "persistent": pending.persistent,
            "return_path": pending.return_path,
            "exp": int(pending.expires_at.timestamp()),
        }
        if pending.email is not None:
            claims["email"] = pending.email
        if pending.deleting_user_id is not None:
            claims["deleting_user_id"] = str(pending.deleting_user_id)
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
        email = claims.get("email")
        deleting_user_id = claims.get("deleting_user_id")
        has_valid_types = (
            all(isinstance(text, str) for text in texts)
            and (email is None or isinstance(email, str))
            and (deleting_user_id is None or is_uuid(deleting_user_id))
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
            email=email,
            deleting_user_id=None if deleting_user_id is None else uuid.UUID(deleting_user_id),
        )


class JwtSignUpSeal:
    """Seals the addresses that Google verified without an account, with a key derived from the
    secret of the API apart from the one of the sign-ins.

    The seal is signed, not encrypted: the browser that keeps it may read its address and its
    name, which are those of its own Google account.
    """

    def __init__(self, *, secret: str) -> None:
        """Derive the key of the seals from the secret of the API (`JWT_SECRET`)."""
        self._key = derive_key(secret=secret, purpose=SIGN_UP_SEAL_PURPOSE)

    def seal(self, pending: PendingGoogleSignUp) -> str:
        """Return the pending sign-up as a JWT, which expires with it."""
        claims: dict[str, object] = {
            "email": pending.email,
            "persistent": pending.persistent,
            "exp": int(pending.expires_at.timestamp()),
        }
        if pending.name is not None:
            claims["name"] = pending.name
        return jwt.encode(claims, self._key, algorithm=SEAL_ALGORITHM)

    def unseal(self, value: str, *, now: datetime) -> PendingGoogleSignUp | None:
        """Return the pending sign-up of a seal, or none when it was changed, signed with another
        key, malformed, or expired at `now`, the time of the clock of the API."""
        try:
            claims = jwt.decode(
                value,
                self._key,
                algorithms=[SEAL_ALGORITHM],
                options={"verify_exp": False, "require": SIGN_UP_SEALED_CLAIMS},
            )
        except jwt.PyJWTError:
            return None
        name = claims.get("name")
        has_valid_types = (
            isinstance(claims["email"], str)
            and (name is None or isinstance(name, str))
            and isinstance(claims["persistent"], bool)
            and isinstance(claims["exp"], int)
        )
        if not has_valid_types:
            return None
        expires_at = datetime.fromtimestamp(claims["exp"], tz=UTC)
        if expires_at <= now:
            return None
        return PendingGoogleSignUp(
            email=claims["email"],
            name=name,
            persistent=claims["persistent"],
            expires_at=expires_at,
        )
