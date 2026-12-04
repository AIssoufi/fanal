"""Access tokens: JSON Web Tokens signed with HMAC SHA-256 by the API, which alone reads them."""

import uuid
from datetime import datetime

import jwt

from fanal.application.auth.errors import InvalidAccessTokenError
from fanal.application.auth.ports import AccessClaims
from fanal.domain.sessions import ACCESS_TOKEN_LIFETIME

ALGORITHM = "HS256"
"""Signature of the tokens: the API both signs and checks them, so a shared secret suffices."""

ISSUER = "fanal-api"
"""Issuer of the tokens, checked when reading one."""

SESSION_CLAIM = "sid"
"""Claim of the session that the token comes from, as OpenID Connect names it."""

REQUIRED_CLAIMS = ["sub", SESSION_CLAIM, "iat", "exp", "iss"]
"""Claims that a token must hold to be read. A token made before the sessions had an id lacks
one: the web app then renews it."""


class JwtAccessTokens:
    """Signs the access tokens of the users, and reads them back."""

    def __init__(self, *, secret: str) -> None:
        """Keep the signing key, `JWT_SECRET`, which never leaves the API."""
        self._secret = secret

    def issue(self, *, user_id: uuid.UUID, session_id: uuid.UUID, now: datetime) -> str:
        """Return a token of the user and their session, valid for `ACCESS_TOKEN_LIFETIME` from
        `now`."""
        claims = {
            "sub": str(user_id),
            SESSION_CLAIM: str(session_id),
            "iat": int(now.timestamp()),
            "exp": int((now + ACCESS_TOKEN_LIFETIME).timestamp()),
            "iss": ISSUER,
        }
        return jwt.encode(claims, self._secret, algorithm=ALGORITHM)

    def read(self, token: str, *, now: datetime) -> AccessClaims:
        """Return the user and the session of a valid token.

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
            session_id = uuid.UUID(str(claims[SESSION_CLAIM]))
        except (jwt.InvalidTokenError, TypeError, ValueError) as error:
            raise InvalidAccessTokenError(str(error)) from error
        if expires_at <= now.timestamp():
            raise InvalidAccessTokenError("The access token has expired.")
        return AccessClaims(user_id=user_id, session_id=session_id)
