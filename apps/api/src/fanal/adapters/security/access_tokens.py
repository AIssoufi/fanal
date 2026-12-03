"""Access tokens: JSON Web Tokens signed with HMAC SHA-256 by the API, which alone reads them."""

import uuid
from datetime import datetime

import jwt

from fanal.domain.sessions import ACCESS_TOKEN_LIFETIME

ALGORITHM = "HS256"
"""Signature of the tokens: the API both signs and checks them, so a shared secret suffices."""

ISSUER = "fanal-api"
"""Issuer of the tokens, checked when reading one."""

REQUIRED_CLAIMS = ["sub", "iat", "exp", "iss"]
"""Claims that a token must hold to be read."""


class InvalidAccessTokenError(ValueError):
    """The access token is malformed, forged, from another issuer or expired."""


class JwtAccessTokens:
    """Signs the access tokens of the users, and reads them back."""

    def __init__(self, *, secret: str) -> None:
        """Keep the signing key, `JWT_SECRET`, which never leaves the API."""
        self._secret = secret

    def issue(self, *, user_id: uuid.UUID, now: datetime) -> str:
        """Return a token of the user, valid for `ACCESS_TOKEN_LIFETIME` from `now`."""
        claims = {
            "sub": str(user_id),
            "iat": int(now.timestamp()),
            "exp": int((now + ACCESS_TOKEN_LIFETIME).timestamp()),
            "iss": ISSUER,
        }
        return jwt.encode(claims, self._secret, algorithm=ALGORITHM)

    def read(self, token: str, *, now: datetime) -> uuid.UUID:
        """Return the user of a valid token.

        The expiry is checked against `now`, the time of the clock of the API, rather than
        against the time of the machine, so that the tests can move it.

        Raises:
            InvalidAccessTokenError: When the token is not valid at `now`.
        """
        try:
            claims = jwt.decode(
                token,
                self._secret,
                algorithms=[ALGORITHM],
                issuer=ISSUER,
                options={"verify_exp": False, "require": REQUIRED_CLAIMS},
            )
            expires_at = int(claims["exp"])
            user_id = uuid.UUID(str(claims["sub"]))
        except (jwt.InvalidTokenError, TypeError, ValueError) as error:
            raise InvalidAccessTokenError(str(error)) from error
        if expires_at <= now.timestamp():
            raise InvalidAccessTokenError("The access token has expired.")
        return user_id
