"""Tests of the client of Google that signs users in: the address of Google, then the exchange of
the code on a token endpoint of the tests, and the check of the identity token that it answers
with, signed by the Google of the tests."""

from collections.abc import Callable
from typing import Any
from urllib.parse import parse_qs

import httpx
import pytest

from fanal.adapters.oauth.google import (
    AUTHORIZATION_ENDPOINT,
    TOKEN_ENDPOINT,
    GoogleOpenIdAccounts,
)
from fanal.application.auth.ports import GoogleIdentity, GoogleSignInError
from fanal.domain.oauth import CODE_CHALLENGE_METHOD
from tests.adapters.security.scheduler_keys import (
    NOW,
    TOKEN_LIFETIME,
    FakeSigningKeys,
    other_key,
    sign,
    unknown_key_id,
)
from tests.application.auth.google_fakes import query_of

pytestmark = pytest.mark.anyio

CLIENT_ID = "1234-fanal.apps.googleusercontent.com"
"""Id of the OAuth client of the tests."""

CLIENT_SECRET = "client-secret-of-the-tests"  # noqa: S105 (secret of the tests)
"""Secret of the OAuth client of the tests."""

REDIRECT_URI = "https://api.fanal.test/auth/google/callback"
"""Address of the API that Google sends the browser back to."""

NONCE = "nonce-of-the-sign-in"
"""Nonce of the sign-in, which the identity token must hold."""

CODE = "4/0AeaYSHB-code-of-google"
"""Code that Google gave."""

VERIFIER = "verifier-of-the-sign-in"
"""PKCE verifier of the sign-in."""

Handler = Callable[[httpx.Request], httpx.Response]
"""Answer of the token endpoint of the tests to a request."""


def id_claims(**changes: Any) -> dict[str, Any]:
    """Return the claims of the identity token of Camille issued at `NOW`; `None` drops one."""
    claims: dict[str, Any] = {
        "iss": "https://accounts.google.com",
        "azp": CLIENT_ID,
        "aud": CLIENT_ID,
        "sub": "104857600000000000001",
        "email": "camille@maisonlumen.fr",
        "email_verified": True,
        "nonce": NONCE,
        "iat": int(NOW.timestamp()),
        "exp": int((NOW + TOKEN_LIFETIME).timestamp()),
        **changes,
    }
    return {name: value for name, value in claims.items() if value is not None}


def answering(token: str | None = None, **body: Any) -> Handler:
    """Return a token endpoint that answers with an identity token signed by Google."""

    def handle(request: httpx.Request) -> httpx.Response:
        return httpx.Response(httpx.codes.OK, json={"id_token": token or sign(id_claims()), **body})

    return handle


def google_of(handler: Handler, *, keys: FakeSigningKeys | None = None) -> GoogleOpenIdAccounts:
    """Return the client of the tests, whose token endpoint answers with `handler`."""
    return GoogleOpenIdAccounts(
        client_id=CLIENT_ID,
        client_secret=CLIENT_SECRET,
        keys=keys or FakeSigningKeys(),
        transport=httpx.MockTransport(handler),
    )


async def identity_from(handler: Handler, **changes: Any) -> GoogleIdentity:
    """Exchange the code of the tests on a token endpoint that answers with `handler`."""
    values = {
        "code": CODE,
        "code_verifier": VERIFIER,
        "redirect_uri": REDIRECT_URI,
        "nonce": NONCE,
        "now": NOW,
        **changes,
    }
    return await google_of(handler).identity_of(**values)


def test_sends_the_user_to_google_for_their_id_their_address_and_their_name() -> None:
    google = google_of(answering())

    url = google.authorization_url(
        redirect_uri=REDIRECT_URI, state="state-1", nonce=NONCE, code_challenge="challenge-1"
    )

    assert url.startswith(f"{AUTHORIZATION_ENDPOINT}?")
    assert query_of(url) == {
        "client_id": CLIENT_ID,
        "redirect_uri": REDIRECT_URI,
        "response_type": "code",
        "scope": "openid email profile",
        "state": "state-1",
        "nonce": NONCE,
        "code_challenge": "challenge-1",
        "code_challenge_method": CODE_CHALLENGE_METHOD,
        "prompt": "select_account",
    }
    assert CLIENT_SECRET not in url


def test_offers_the_account_of_an_address_first() -> None:
    google = google_of(answering())

    url = google.authorization_url(
        redirect_uri=REDIRECT_URI,
        state="state-1",
        nonce=NONCE,
        code_challenge="challenge-1",
        login_hint="camille+lumen@maisonlumen.fr",
    )

    query = query_of(url)
    assert query["login_hint"] == "camille+lumen@maisonlumen.fr"
    assert query["prompt"] == "select_account"


async def test_exchanges_the_code_with_its_verifier_and_the_secret_of_the_client() -> None:
    requests: list[httpx.Request] = []

    def handle(request: httpx.Request) -> httpx.Response:
        requests.append(request)
        return answering()(request)

    identity = await identity_from(handle)

    assert identity == GoogleIdentity(
        subject="104857600000000000001", email="camille@maisonlumen.fr", email_verified=True
    )
    [request] = requests
    assert request.method == "POST"
    assert str(request.url) == TOKEN_ENDPOINT
    assert parse_qs(request.content.decode()) == {
        "grant_type": ["authorization_code"],
        "code": [CODE],
        "code_verifier": [VERIFIER],
        "redirect_uri": [REDIRECT_URI],
        "client_id": [CLIENT_ID],
        "client_secret": [CLIENT_SECRET],
    }


@pytest.mark.parametrize("email_verified", [None, False, "true"])
async def test_tells_an_address_that_google_did_not_verify(email_verified: object) -> None:
    token = sign(id_claims(email_verified=email_verified))

    identity = await identity_from(answering(token))

    assert not identity.email_verified


async def test_gives_the_name_of_the_account() -> None:
    token = sign(id_claims(name="Camille Roux"))

    identity = await identity_from(answering(token))

    assert identity.name == "Camille Roux"


@pytest.mark.parametrize("name", [None, 12, ["Camille"], {"given": "Camille"}, True])
async def test_gives_no_name_without_a_text(name: object) -> None:
    token = sign(id_claims(name=name))

    identity = await identity_from(answering(token))

    assert identity.name is None
    assert identity.email == "camille@maisonlumen.fr"


async def test_accepts_the_other_issuer_of_google_and_a_token_without_azp() -> None:
    token = sign(id_claims(iss="accounts.google.com", azp=None))

    identity = await identity_from(answering(token))

    assert identity.email == "camille@maisonlumen.fr"


async def test_accepts_a_token_for_several_audiences_given_to_this_client() -> None:
    token = sign(id_claims(aud=[CLIENT_ID, "another-client"]))

    identity = await identity_from(answering(token))

    assert identity.subject == "104857600000000000001"


@pytest.mark.parametrize(
    ("status", "body", "reason"),
    [
        (httpx.codes.BAD_REQUEST, {"error": "invalid_grant"}, "invalid_grant"),
        (httpx.codes.UNAUTHORIZED, {"error": "invalid_client"}, "invalid_client"),
        (httpx.codes.INTERNAL_SERVER_ERROR, None, "status 500"),
        (httpx.codes.BAD_REQUEST, ["not", "an", "object"], "status 400"),
    ],
)
async def test_fails_when_google_refuses_the_code(status: int, body: Any, reason: str) -> None:
    def handle(request: httpx.Request) -> httpx.Response:
        if body is None:
            return httpx.Response(status, text="Server error")
        return httpx.Response(status, json=body)

    with pytest.raises(GoogleSignInError, match=f"refused the code: {reason}"):
        await identity_from(handle)


async def test_fails_when_google_cannot_be_reached() -> None:
    def handle(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("Connection refused", request=request)

    with pytest.raises(GoogleSignInError, match="could not be reached"):
        await identity_from(handle)


@pytest.mark.parametrize(
    ("response", "reason"),
    [
        (httpx.Response(httpx.codes.OK, text="<html>"), "not JSON"),
        (httpx.Response(httpx.codes.OK, json={"access_token": "a"}), "without an identity"),
        (httpx.Response(httpx.codes.OK, json={"id_token": 12}), "without an identity"),
        (httpx.Response(httpx.codes.OK, json=["id_token"]), "without an identity"),
    ],
)
async def test_fails_on_an_answer_without_an_identity_token(
    response: httpx.Response, reason: str
) -> None:
    with pytest.raises(GoogleSignInError, match=reason):
        await identity_from(lambda request: response)


@pytest.mark.parametrize(
    "token",
    [
        sign(id_claims(), key=other_key()),
        sign(id_claims(), key_id=unknown_key_id()),
        sign(id_claims(), key="a-shared-secret-that-google-never-uses", algorithm="HS256"),
        sign(id_claims(aud="another-client")),
        sign(id_claims(iss="https://evil.example")),
        sign(id_claims(nonce=None)),
        sign(id_claims(email=None)),
        sign(id_claims(sub=None)),
        sign(id_claims(exp=None)),
        "not.a.token",
    ],
    ids=[
        "other key",
        "unknown key",
        "shared secret",
        "other audience",
        "other issuer",
        "no nonce",
        "no address",
        "no account",
        "no expiry",
        "malformed",
    ],
)
async def test_refuses_a_token_that_google_did_not_sign_for_this_client(token: str) -> None:
    with pytest.raises(GoogleSignInError, match="not valid"):
        await identity_from(answering(token))


async def test_fails_when_the_keys_of_google_cannot_be_fetched() -> None:
    google = google_of(answering(), keys=FakeSigningKeys(unreachable=True))

    with pytest.raises(GoogleSignInError, match="not valid"):
        await google.identity_of(
            code=CODE, code_verifier=VERIFIER, redirect_uri=REDIRECT_URI, nonce=NONCE, now=NOW
        )


async def test_refuses_an_expired_token() -> None:
    with pytest.raises(GoogleSignInError, match="expired"):
        await identity_from(answering(), now=NOW + TOKEN_LIFETIME)


async def test_refuses_the_token_of_another_sign_in() -> None:
    with pytest.raises(GoogleSignInError, match="nonce of another sign-in"):
        await identity_from(answering(), nonce="nonce-of-another-sign-in")


async def test_refuses_a_token_given_to_another_client() -> None:
    token = sign(id_claims(aud=[CLIENT_ID, "another-client"], azp="another-client"))

    with pytest.raises(GoogleSignInError, match="another client"):
        await identity_from(answering(token))


@pytest.mark.parametrize("changes", [{"sub": 104857600000000000001}, {"email": ["a@b.fr"]}])
async def test_refuses_an_account_or_an_address_that_is_not_text(
    changes: dict[str, Any],
) -> None:
    with pytest.raises(GoogleSignInError):
        await identity_from(answering(sign(id_claims(**changes))))
