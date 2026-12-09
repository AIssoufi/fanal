"""Double of Google for the sign-in with Google: an address of its own, and the identity that it
gives for any code, or the error that it raises."""

from dataclasses import dataclass, field
from datetime import datetime
from urllib.parse import parse_qs, urlencode, urlsplit

from fanal.adapters.security.sign_in_seal import JwtSignInSeal, JwtSignUpSeal
from fanal.application.auth.ports import GoogleIdentity, GoogleSignInError, GoogleSignInServices
from tests.application.auth.fakes import FakeServices

GOOGLE_PAGE = "https://accounts.google.test/auth"
"""Page of the Google of the tests where the user picks their account."""

SEAL_SECRET = "seal-secret-of-the-tests-0123456789abcdef"  # noqa: S105 (secret of the tests)
"""Secret of the API of the tests, from which the key of the seals derives."""

CAMILLE = GoogleIdentity(
    subject="104857600000000000001", email="camille@maisonlumen.fr", email_verified=True
)
"""Google account of Camille Roux, at the address of her account of Fanal."""

JADE = GoogleIdentity(
    subject="104857600000000000003",
    email="jade.morel@gmail.com",
    email_verified=True,
    name="Jade Morel",
)
"""Google account of Jade Morel, at an address without an account of Fanal."""


@dataclass(frozen=True)
class Exchange:
    """A code that the use case exchanged, with what came with it."""

    code: str
    code_verifier: str
    redirect_uri: str
    nonce: str
    now: datetime


@dataclass
class FakeGoogle:
    """Google of the tests: it gives `identity` for any code, or raises `error`."""

    identity: GoogleIdentity = CAMILLE
    error: str | None = None
    exchanges: list[Exchange] = field(default_factory=list)

    def authorization_url(
        self,
        *,
        redirect_uri: str,
        state: str,
        nonce: str,
        code_challenge: str,
        login_hint: str | None = None,
    ) -> str:
        query = {
            "redirect_uri": redirect_uri,
            "state": state,
            "nonce": nonce,
            "code_challenge": code_challenge,
        }
        if login_hint is not None:
            query["login_hint"] = login_hint
        return f"{GOOGLE_PAGE}?{urlencode(query)}"

    async def identity_of(
        self, *, code: str, code_verifier: str, redirect_uri: str, nonce: str, now: datetime
    ) -> GoogleIdentity:
        self.exchanges.append(
            Exchange(
                code=code,
                code_verifier=code_verifier,
                redirect_uri=redirect_uri,
                nonce=nonce,
                now=now,
            )
        )
        if self.error is not None:
            raise GoogleSignInError(self.error)
        return self.identity


def google_services_of(*, google: FakeGoogle, fakes: FakeServices) -> GoogleSignInServices:
    """Return the services of the sign-in with Google, on the double of Google and the clock of
    the doubles of the authentication."""
    return GoogleSignInServices(
        google=google,
        seal=JwtSignInSeal(secret=SEAL_SECRET),
        clock=fakes.clock,
        sign_up_seal=JwtSignUpSeal(secret=SEAL_SECRET),
    )


def query_of(url: str) -> dict[str, str]:
    """Return the query of an address, one value per name."""
    return {name: value for name, [value] in parse_qs(urlsplit(url).query).items()}
