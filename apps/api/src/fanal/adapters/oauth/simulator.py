"""The Simulator as the authorization server of every network: it lets Fanal publish as a user who
accepts would, and checks the PKCE challenge as a network does."""

import hmac
import re
import secrets
import unicodedata
from datetime import UTC, datetime, timedelta
from typing import Any
from urllib.parse import urlencode

import jwt

from fanal.application.accounts.errors import GrantRefusedError
from fanal.application.accounts.ports import GrantedAccount
from fanal.application.auth.ports import Clock
from fanal.domain.oauth import CODE_CHALLENGE_METHOD, code_challenge_of
from fanal.domain.social_accounts import ACCOUNT_NAME_MAX_LENGTH, Network

CLIENT_ID = "fanal"
"""Id of Fanal as a client of the Simulator."""

SCOPE = "publish read_stats"
"""What Fanal asks to do on the account: publish, and read the statistics of its posts."""

CODE_LIFETIME = timedelta(minutes=5)
"""Time that a code of the Simulator is worth a token."""

TOKEN_LIFETIME = timedelta(days=60)
"""Life of a token of the Simulator, as the tokens of most networks."""

CODE_AUDIENCE = "fanal-simulator-code"
"""Audience of the codes, so that no other token of the API passes for one."""

CODE_ALGORITHM = "HS256"
"""Signature of the codes."""

SIGNING_PURPOSE = b"fanal-simulator-oauth"
"""Purpose that derives the key of the codes from the secret of the API."""

GRANT_PREFIX = "simulator-"
"""Start of the tokens of the Simulator, which tells them apart in a log."""

DEFAULT_ACCOUNT_NAME = "Compte simulé"
"""Name of an account granted without a hint of its name."""

LINKEDIN_HANDLE = "Page entreprise"
"""What a LinkedIn account shows under its name, as the page of a company of the demo."""

DEFAULT_HANDLE = "fanal"
"""Handle of an account whose name holds no letter nor digit."""

HANDLE_PATTERN = re.compile(r"[^a-z0-9]")
"""What a handle of the Simulator leaves out of the name of the account."""

HANDLE_PREFIX = "@"
"""Start of the handles of the networks but LinkedIn."""

RESPONSE_TYPE = "code"
"""The only response type of the Simulator: the authorization code grant."""

UNSUPPORTED_RESPONSE_TYPE = "unsupported_response_type"
"""Error of an authorization request that asks for another response type (RFC 6749)."""

INVALID_REQUEST = "invalid_request"
"""Error of an authorization request without a state or a S256 challenge (RFC 6749, RFC 7636)."""


def authorization_error(
    *, response_type: str, state: str, code_challenge: str, code_challenge_method: str
) -> str | None:
    """Return the OAuth error of an authorization request whose client and address are right, or
    none when the Simulator accepts it: it asks for a code, has a state, and a PKCE challenge
    made with S256."""
    if response_type != RESPONSE_TYPE:
        return UNSUPPORTED_RESPONSE_TYPE
    is_challenged = bool(code_challenge) and code_challenge_method == CODE_CHALLENGE_METHOD
    if not state or not is_challenged:
        return INVALID_REQUEST
    return None


def handle_of(*, network: Network, name: str) -> str:
    """Return the handle of an account of the Simulator: « Page entreprise » on LinkedIn, the name
    without accents, spaces nor signs after an at sign elsewhere, such as "@maisonlumen", within
    the length of a handle."""
    if network is Network.LINKEDIN:
        return LINKEDIN_HANDLE
    plain = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode("ascii")
    slug = HANDLE_PATTERN.sub("", plain.lower()) or DEFAULT_HANDLE
    return f"{HANDLE_PREFIX}{slug}"[:ACCOUNT_NAME_MAX_LENGTH]


class SimulatorOAuthProvider:
    """Authorization server of the Simulator, served by the API itself.

    Its authorization page accepts at once and sends the user back with a code. The code is signed
    rather than stored, so that any instance of the API exchanges it: it holds the network, the
    address to come back to, the PKCE challenge and the name of the account, and lasts five
    minutes.
    """

    def __init__(self, *, secret: str, base_url: str, clock: Clock) -> None:
        """Take the secret of the API, from which the key of the codes is derived, the address of
        the API that serves the authorization page, and the clock."""
        self._key = hmac.new(secret.encode(), SIGNING_PURPOSE, "sha256").hexdigest()
        self._base_url = base_url.rstrip("/")
        self._clock = clock

    def authorize_url(
        self,
        *,
        network: Network,
        state: str,
        code_challenge: str,
        redirect_uri: str,
        login_hint: str,
    ) -> str:
        """Return the address of the authorization page of the Simulator for a network."""
        query = urlencode(
            {
                "response_type": RESPONSE_TYPE,
                "client_id": CLIENT_ID,
                "redirect_uri": redirect_uri,
                "scope": SCOPE,
                "state": state,
                "code_challenge": code_challenge,
                "code_challenge_method": CODE_CHALLENGE_METHOD,
                "login_hint": login_hint,
            }
        )
        return f"{self._base_url}/simulator/{network.value}/authorize?{query}"

    def issue_code(
        self, *, network: Network, redirect_uri: str, code_challenge: str, login_hint: str
    ) -> str:
        """Return the code that the authorization page sends back, signed for five minutes."""
        expires_at = self._clock.now() + CODE_LIFETIME
        claims: dict[str, Any] = {
            "aud": CODE_AUDIENCE,
            "network": network.value,
            "redirect_uri": redirect_uri,
            "challenge": code_challenge,
            "name": login_hint,
            "exp": int(expires_at.timestamp()),
            "jti": secrets.token_urlsafe(),
        }
        return jwt.encode(claims, self._key, algorithm=CODE_ALGORITHM)

    def read_code(self, code: str) -> dict[str, Any]:
        """Return the claims of a code of the Simulator that has not expired.

        Raises:
            GrantRefusedError: When the code is not one, or expired on the clock of the API.
        """
        try:
            claims = jwt.decode(
                code,
                self._key,
                algorithms=[CODE_ALGORITHM],
                audience=CODE_AUDIENCE,
                options={"verify_exp": False, "require": ["exp"]},
            )
        except jwt.PyJWTError as error:
            raise GrantRefusedError from error
        expires_at = datetime.fromtimestamp(claims["exp"], tz=UTC)
        if expires_at <= self._clock.now():
            raise GrantRefusedError
        return claims

    async def exchange_code(
        self, *, network: Network, code: str, code_verifier: str, redirect_uri: str
    ) -> GrantedAccount:
        """Return the account and the token that a code is worth.

        Raises:
            GrantRefusedError: When the code is not one, expired, was given for another network or
                address, or when the verifier does not hash to its challenge.
        """
        claims = self.read_code(code)
        challenge = code_challenge_of(code_verifier)
        is_same_request = (
            claims.get("network") == network.value
            and claims.get("redirect_uri") == redirect_uri
            and hmac.compare_digest(str(claims.get("challenge", "")), challenge)
        )
        if not is_same_request:
            raise GrantRefusedError
        hint = str(claims.get("name") or "").strip()[:ACCOUNT_NAME_MAX_LENGTH]
        name = hint or DEFAULT_ACCOUNT_NAME
        return GrantedAccount(
            display_name=name,
            handle=handle_of(network=network, name=name),
            access_token=f"{GRANT_PREFIX}{secrets.token_urlsafe()}",
            expires_at=self._clock.now() + TOKEN_LIFETIME,
        )
