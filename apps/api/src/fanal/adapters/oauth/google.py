"""Google as the provider of OpenID Connect that signs users in: the address where the user picks
their account, then the exchange of the code for an identity token, checked with the public keys
of Google (https://developers.google.com/identity/openid-connect/openid-connect)."""

import hmac
from datetime import datetime, timedelta
from typing import Any
from urllib.parse import urlencode

import anyio
import httpx
import jwt

from fanal.adapters.security.google_keys import GOOGLE_ISSUERS, SIGNATURE_ALGORITHMS, SigningKeys
from fanal.application.auth.ports import GoogleIdentity, GoogleSignInError
from fanal.domain.oauth import CODE_CHALLENGE_METHOD

AUTHORIZATION_ENDPOINT = "https://accounts.google.com/o/oauth2/v2/auth"
"""Page of Google where the user picks their account, from its discovery document."""

TOKEN_ENDPOINT = "https://oauth2.googleapis.com/token"  # noqa: S105 (an address, not a secret)
"""Address of Google that exchanges a code for an identity token."""

SCOPES = "openid email profile"
"""What Fanal asks: the id of the account, its address, and its name for the step of a sign-up
(`profile`, which also gives a picture that Fanal leaves aside)."""

PICK_ACCOUNT_PROMPT = "select_account"
"""Makes Google offer every account of the browser, rather than sign in the last one used."""

REQUIRED_CLAIMS = ["iss", "aud", "exp", "sub", "email", "nonce"]
"""Claims that an identity token must hold."""

REQUEST_TIMEOUT = timedelta(seconds=10)
"""Longest wait for Google, while the browser waits for the API."""


class GoogleOpenIdAccounts:
    """The OAuth client of Fanal at Google, which signs users in with their Google account."""

    def __init__(
        self,
        *,
        client_id: str,
        client_secret: str,
        keys: SigningKeys,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        """Sign in through the OAuth client `client_id` of the Google Cloud project.

        Args:
            client_id: Id of the OAuth client, which the identity tokens name as audience.
            client_secret: Secret of the OAuth client, sent with each code.
            keys: Public keys of Google, which sign the identity tokens.
            transport: Transport of the requests to Google, the network but in the tests.
        """
        self._client_id = client_id
        self._client_secret = client_secret
        self._keys = keys
        self._transport = transport

    def authorization_url(
        self,
        *,
        redirect_uri: str,
        state: str,
        nonce: str,
        code_challenge: str,
        login_hint: str | None = None,
    ) -> str:
        """Return the address of Google where the user picks their account, the one of
        `login_hint` first when given (an address)."""
        query = {
            "client_id": self._client_id,
            "redirect_uri": redirect_uri,
            "response_type": "code",
            "scope": SCOPES,
            "state": state,
            "nonce": nonce,
            "code_challenge": code_challenge,
            "code_challenge_method": CODE_CHALLENGE_METHOD,
            "prompt": PICK_ACCOUNT_PROMPT,
        }
        if login_hint is not None:
            query["login_hint"] = login_hint
        return f"{AUTHORIZATION_ENDPOINT}?{urlencode(query)}"

    async def identity_of(
        self, *, code: str, code_verifier: str, redirect_uri: str, nonce: str, now: datetime
    ) -> GoogleIdentity:
        """Exchange a code with its PKCE verifier, check the identity token that Google answers
        with, and return the identity that it holds.

        Raises:
            GoogleSignInError: When Google refuses the code or cannot be reached, or when the
                token is not signed by Google, not for this client, expired at `now`, or of
                another nonce.
        """
        token = await self._exchange(
            code=code, code_verifier=code_verifier, redirect_uri=redirect_uri
        )
        claims = await self._check(token=token, nonce=nonce, now=now)
        return GoogleIdentity(
            subject=str(claims["sub"]),
            email=str(claims["email"]),
            email_verified=claims.get("email_verified") is True,
            name=name_of(claims),
        )

    async def _exchange(self, *, code: str, code_verifier: str, redirect_uri: str) -> str:
        """Return the identity token that Google gives for a code."""
        form = {
            "grant_type": "authorization_code",
            "code": code,
            "code_verifier": code_verifier,
            "redirect_uri": redirect_uri,
            "client_id": self._client_id,
            "client_secret": self._client_secret,
        }
        try:
            async with httpx.AsyncClient(
                transport=self._transport, timeout=REQUEST_TIMEOUT.total_seconds()
            ) as client:
                response = await client.post(TOKEN_ENDPOINT, data=form)
        except httpx.HTTPError as error:
            raise GoogleSignInError(f"Google could not be reached: {error}") from error
        if response.status_code != httpx.codes.OK:
            raise GoogleSignInError(f"Google refused the code: {error_of(response)}.")
        try:
            body = response.json()
        except ValueError as error:
            raise GoogleSignInError("Google answered with a body that is not JSON.") from error
        token = body.get("id_token") if isinstance(body, dict) else None
        if not isinstance(token, str):
            raise GoogleSignInError("Google answered without an identity token.")
        return token

    async def _check(self, *, token: str, nonce: str, now: datetime) -> dict[str, Any]:
        """Return the claims of an identity token signed by Google for this client and this
        sign-in, still valid at `now`."""
        try:
            # Fetching the keys blocks: it runs in a thread, away from the other requests.
            key = await anyio.to_thread.run_sync(self._keys.key_for, token)
            claims: dict[str, Any] = jwt.decode(
                token,
                key,
                algorithms=SIGNATURE_ALGORITHMS,
                audience=self._client_id,
                issuer=GOOGLE_ISSUERS,
                options={
                    "verify_exp": False,
                    "verify_iat": False,
                    "verify_nbf": False,
                    "require": REQUIRED_CLAIMS,
                },
            )
        except jwt.PyJWTError as error:
            raise GoogleSignInError(f"The identity token is not valid: {error}") from error
        expires_at = claims["exp"]
        is_current = isinstance(expires_at, int | float) and expires_at > now.timestamp()
        has_nonce = isinstance(claims["nonce"], str) and hmac.compare_digest(claims["nonce"], nonce)
        is_for_this_client = claims.get("azp", self._client_id) == self._client_id
        if not is_current:
            raise GoogleSignInError("The identity token expired.")
        if not has_nonce:
            raise GoogleSignInError("The identity token holds the nonce of another sign-in.")
        if not is_for_this_client:
            raise GoogleSignInError("The identity token was given to another client.")
        if not isinstance(claims["sub"], str) or not isinstance(claims["email"], str):
            raise GoogleSignInError("The identity token names no account or no address.")
        return claims


def error_of(response: httpx.Response) -> str:
    """Return the error that Google names in a refusal, such as `invalid_grant`, or its status."""
    try:
        body = response.json()
    except ValueError:
        body = None
    error = body.get("error") if isinstance(body, dict) else None
    return str(error) if isinstance(error, str) else f"status {response.status_code}"


def name_of(claims: dict[str, Any]) -> str | None:
    """Return the full name of an identity token (`name`), or none when it holds none, or a value
    that is not a text."""
    name = claims.get("name")
    return name if isinstance(name, str) else None
