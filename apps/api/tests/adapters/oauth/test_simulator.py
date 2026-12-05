"""Tests of the Simulator as the authorization server of the networks: its addresses, its codes and
the PKCE check of their exchange."""

import hmac
from datetime import timedelta
from typing import Any
from urllib.parse import parse_qs, urlsplit

import jwt
import pytest

from fanal.adapters.oauth.simulator import (
    CODE_ALGORITHM,
    CODE_AUDIENCE,
    CODE_LIFETIME,
    DEFAULT_ACCOUNT_NAME,
    INVALID_REQUEST,
    SIGNING_PURPOSE,
    TOKEN_LIFETIME,
    UNSUPPORTED_RESPONSE_TYPE,
    SimulatorOAuthProvider,
    authorization_error,
    handle_of,
)
from fanal.application.accounts.errors import GrantRefusedError
from fanal.domain.oauth import code_challenge_of
from fanal.domain.social_accounts import ACCOUNT_NAME_MAX_LENGTH, Network
from tests.application.auth.fakes import START, FixedClock

pytestmark = pytest.mark.anyio

SECRET = "s" * 32
"""Secret of the API in the tests."""

BASE_URL = "https://api.test/"
"""Address of the API in the tests, with the trailing slash of `request.base_url`."""

CALLBACK = "https://api.test/accounts/callback/linkedin"
"""Address that LinkedIn sends the user back to."""

VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"
"""PKCE verifier of the tests, from RFC 7636."""


@pytest.fixture
def clock() -> FixedClock:
    """Clock of the test, at the start of the tests."""
    return FixedClock()


@pytest.fixture
def provider(clock: FixedClock) -> SimulatorOAuthProvider:
    """Simulator of the test."""
    return SimulatorOAuthProvider(secret=SECRET, base_url=BASE_URL, clock=clock)


def issue(
    provider: SimulatorOAuthProvider,
    *,
    network: Network = Network.LINKEDIN,
    login_hint: str = "Maison Lumen",
) -> str:
    """Return a code of the Simulator for the verifier of the tests."""
    return provider.issue_code(
        network=network,
        redirect_uri=CALLBACK,
        code_challenge=code_challenge_of(VERIFIER),
        login_hint=login_hint,
    )


def sign(claims: dict[str, Any], *, secret: str = SECRET) -> str:
    """Return a code signed as the Simulator signs them, with chosen claims."""
    key = hmac.new(secret.encode(), SIGNING_PURPOSE, "sha256").hexdigest()
    return jwt.encode(claims, key, algorithm=CODE_ALGORITHM)


def claims_of(code: str) -> dict[str, Any]:
    """Return the claims of a code, unchecked."""
    claims: dict[str, Any] = jwt.decode(code, options={"verify_signature": False})
    return claims


@pytest.mark.parametrize(
    ("network", "name", "handle"),
    [
        (Network.FACEBOOK, "Maison Lumen", "@maisonlumen"),
        (Network.YOUTUBE, "Lumen Atelier", "@lumenatelier"),
        (Network.TIKTOK, "lumen.atelier", "@lumenatelier"),
        (Network.X, "Éclat d’Été 2026", "@eclatdete2026"),
        (Network.X, "!!!", "@fanal"),
        (Network.X, "", "@fanal"),
        (Network.LINKEDIN, "Maison Lumen", "Page entreprise"),
        (Network.LINKEDIN, "", "Page entreprise"),
    ],
)
def test_makes_a_handle_from_the_name(network: Network, name: str, handle: str) -> None:
    assert handle_of(network=network, name=name) == handle


def test_caps_a_handle_at_the_length_of_a_handle() -> None:
    handle = handle_of(network=Network.X, name="a" * 300)

    assert handle == "@" + "a" * (ACCOUNT_NAME_MAX_LENGTH - 1)


@pytest.mark.parametrize(
    ("changes", "error"),
    [
        ({}, None),
        ({"response_type": "token"}, UNSUPPORTED_RESPONSE_TYPE),
        ({"response_type": ""}, UNSUPPORTED_RESPONSE_TYPE),
        ({"state": ""}, INVALID_REQUEST),
        ({"code_challenge": ""}, INVALID_REQUEST),
        ({"code_challenge_method": "plain"}, INVALID_REQUEST),
        ({"code_challenge_method": "s256"}, INVALID_REQUEST),
        ({"code_challenge_method": ""}, INVALID_REQUEST),
    ],
)
def test_accepts_only_a_code_request_with_a_state_and_a_s256_challenge(
    changes: dict[str, str], error: str | None
) -> None:
    request = {
        "response_type": "code",
        "state": "state",
        "code_challenge": code_challenge_of(VERIFIER),
        "code_challenge_method": "S256",
    } | changes

    assert authorization_error(**request) == error


def test_gives_the_address_of_its_authorization_page(provider: SimulatorOAuthProvider) -> None:
    url = provider.authorize_url(
        network=Network.TIKTOK,
        state="a state",
        code_challenge="challenge",
        redirect_uri="https://api.test/accounts/callback/tiktok",
        login_hint="Maison Lumen",
    )

    parts = urlsplit(url)
    assert f"{parts.scheme}://{parts.netloc}{parts.path}" == (
        "https://api.test/simulator/tiktok/authorize"
    )
    assert parse_qs(parts.query) == {
        "response_type": ["code"],
        "client_id": ["fanal"],
        "redirect_uri": ["https://api.test/accounts/callback/tiktok"],
        "scope": ["publish read_stats"],
        "state": ["a state"],
        "code_challenge": ["challenge"],
        "code_challenge_method": ["S256"],
        "login_hint": ["Maison Lumen"],
    }


async def test_exchanges_a_code_for_the_account_of_the_hint(
    provider: SimulatorOAuthProvider,
) -> None:
    code = issue(provider, network=Network.FACEBOOK)

    grant = await provider.exchange_code(
        network=Network.FACEBOOK,
        code=code,
        code_verifier=VERIFIER,
        redirect_uri=CALLBACK,
    )

    assert (grant.display_name, grant.handle) == ("Maison Lumen", "@maisonlumen")
    assert grant.access_token.startswith("simulator-")
    assert grant.expires_at == START + TOKEN_LIFETIME


async def test_gives_a_new_token_at_each_exchange(provider: SimulatorOAuthProvider) -> None:
    first = await provider.exchange_code(
        network=Network.LINKEDIN,
        code=issue(provider),
        code_verifier=VERIFIER,
        redirect_uri=CALLBACK,
    )
    second = await provider.exchange_code(
        network=Network.LINKEDIN,
        code=issue(provider),
        code_verifier=VERIFIER,
        redirect_uri=CALLBACK,
    )

    assert first.access_token != second.access_token


def test_signs_a_code_with_the_request_and_five_minutes(provider: SimulatorOAuthProvider) -> None:
    claims = claims_of(issue(provider))

    assert claims["aud"] == CODE_AUDIENCE
    assert claims["network"] == "linkedin"
    assert claims["redirect_uri"] == CALLBACK
    assert claims["challenge"] == code_challenge_of(VERIFIER)
    assert claims["name"] == "Maison Lumen"
    assert claims["exp"] == int((START + CODE_LIFETIME).timestamp())


@pytest.mark.parametrize(
    ("hint", "name"),
    [
        ("  Lumen Atelier  ", "Lumen Atelier"),
        ("", DEFAULT_ACCOUNT_NAME),
        ("   ", DEFAULT_ACCOUNT_NAME),
        ("n" * 300, "n" * ACCOUNT_NAME_MAX_LENGTH),
    ],
)
async def test_names_the_account_after_the_hint(
    provider: SimulatorOAuthProvider, hint: str, name: str
) -> None:
    grant = await provider.exchange_code(
        network=Network.LINKEDIN,
        code=issue(provider, login_hint=hint),
        code_verifier=VERIFIER,
        redirect_uri=CALLBACK,
    )

    assert grant.display_name == name
    assert len(grant.handle) <= ACCOUNT_NAME_MAX_LENGTH


@pytest.mark.parametrize(
    "change",
    [
        {"network": Network.X},
        {"redirect_uri": "https://ailleurs.test/accounts/callback/linkedin"},
        {"code_verifier": VERIFIER + "x"},
        {"code_verifier": ""},
    ],
)
async def test_refuses_a_code_used_for_another_request(
    provider: SimulatorOAuthProvider, change: dict[str, Any]
) -> None:
    exchange = {
        "network": Network.LINKEDIN,
        "code": issue(provider),
        "code_verifier": VERIFIER,
        "redirect_uri": CALLBACK,
    } | change

    with pytest.raises(GrantRefusedError):
        await provider.exchange_code(**exchange)


@pytest.mark.parametrize(
    ("elapsed", "is_valid"),
    [
        (CODE_LIFETIME - timedelta(seconds=1), True),
        (CODE_LIFETIME, False),
        (CODE_LIFETIME + timedelta(days=1), False),
    ],
)
async def test_a_code_lasts_five_minutes(
    provider: SimulatorOAuthProvider, clock: FixedClock, elapsed: timedelta, is_valid: bool
) -> None:
    code = issue(provider)
    clock.advance(elapsed)

    if is_valid:
        grant = await provider.exchange_code(
            network=Network.LINKEDIN, code=code, code_verifier=VERIFIER, redirect_uri=CALLBACK
        )
        assert grant.handle == "Page entreprise"
        return
    with pytest.raises(GrantRefusedError):
        await provider.exchange_code(
            network=Network.LINKEDIN, code=code, code_verifier=VERIFIER, redirect_uri=CALLBACK
        )


def valid_claims() -> dict[str, Any]:
    """Return the claims of a code that the Simulator would accept."""
    return {
        "aud": CODE_AUDIENCE,
        "network": "linkedin",
        "redirect_uri": CALLBACK,
        "challenge": code_challenge_of(VERIFIER),
        "name": "Maison Lumen",
        "exp": int((START + CODE_LIFETIME).timestamp()),
    }


@pytest.mark.parametrize(
    "code",
    [
        "",
        "not-a-code",
        sign(valid_claims(), secret="t" * 32),
        sign(valid_claims() | {"aud": "fanal-access"}),
        sign({key: value for key, value in valid_claims().items() if key != "aud"}),
        sign({key: value for key, value in valid_claims().items() if key != "exp"}),
        sign({key: value for key, value in valid_claims().items() if key != "challenge"}),
        sign({key: value for key, value in valid_claims().items() if key != "network"}),
        jwt.encode(valid_claims(), key="", algorithm="none"),
    ],
    ids=[
        "empty",
        "garbage",
        "other secret",
        "other audience",
        "no audience",
        "no end",
        "no challenge",
        "no network",
        "unsigned",
    ],
)
async def test_refuses_a_code_that_it_did_not_issue_whole(
    provider: SimulatorOAuthProvider, code: str
) -> None:
    with pytest.raises(GrantRefusedError):
        await provider.exchange_code(
            network=Network.LINKEDIN, code=code, code_verifier=VERIFIER, redirect_uri=CALLBACK
        )


async def test_accepts_a_code_signed_with_the_same_secret(provider: SimulatorOAuthProvider) -> None:
    grant = await provider.exchange_code(
        network=Network.LINKEDIN,
        code=sign(valid_claims()),
        code_verifier=VERIFIER,
        redirect_uri=CALLBACK,
    )

    assert grant.display_name == "Maison Lumen"
