"""Tests of the seal of a sign-in with Google: what the cookie carries comes back as it was, and
nothing else comes back at all."""

import hmac
from datetime import timedelta
from typing import Any

import jwt
import pytest

from fanal.adapters.security.sign_in_seal import SEAL_PURPOSE, JwtSignInSeal
from fanal.application.auth.ports import PendingGoogleSignIn
from tests.application.auth.fakes import START

SECRET = "seal-secret-of-the-tests-0123456789abcdef"  # noqa: S105 (secret of the tests)
"""Secret of the API of the tests."""

OTHER_SECRET = "another-secret-of-another-api-0123456789"  # noqa: S105 (secret of the tests)
"""Secret of another API."""

PENDING = PendingGoogleSignIn(
    state="state-0123456789",
    nonce="nonce-0123456789",
    code_verifier="verifier-0123456789",
    persistent=True,
    return_path="/calendrier?vue=semaine",
    expires_at=START + timedelta(minutes=10),
)
"""A sign-in on its way, which expires ten minutes after `START`."""


def key_of(secret: str) -> str:
    """Return the key that the seal derives from a secret."""
    return hmac.new(secret.encode(), SEAL_PURPOSE, "sha256").hexdigest()


def claims_of(**changes: Any) -> dict[str, Any]:
    """Return the claims of the seal of `PENDING`, with some changed; `None` drops one."""
    claims = {
        "state": PENDING.state,
        "nonce": PENDING.nonce,
        "verifier": PENDING.code_verifier,
        "persistent": PENDING.persistent,
        "return_path": PENDING.return_path,
        "exp": int(PENDING.expires_at.timestamp()),
        **changes,
    }
    return {name: value for name, value in claims.items() if value is not None}


@pytest.fixture
def seal() -> JwtSignInSeal:
    """Seal of the API of the tests."""
    return JwtSignInSeal(secret=SECRET)


def test_gives_back_the_pending_sign_in(seal: JwtSignInSeal) -> None:
    assert seal.unseal(seal.seal(PENDING), now=START) == PENDING


def test_gives_back_a_sign_in_until_its_last_second(seal: JwtSignInSeal) -> None:
    sealed = seal.seal(PENDING)

    assert seal.unseal(sealed, now=PENDING.expires_at - timedelta(seconds=1)) == PENDING
    assert seal.unseal(sealed, now=PENDING.expires_at) is None


def test_refuses_a_seal_of_another_secret(seal: JwtSignInSeal) -> None:
    other = JwtSignInSeal(secret=OTHER_SECRET)

    assert seal.unseal(other.seal(PENDING), now=START) is None


def test_refuses_a_token_signed_with_the_secret_itself(seal: JwtSignInSeal) -> None:
    sealed = jwt.encode(claims_of(), SECRET, algorithm="HS256")

    assert seal.unseal(sealed, now=START) is None


def test_refuses_a_changed_seal(seal: JwtSignInSeal) -> None:
    header, _, signature = seal.seal(PENDING).split(".")
    other_claims = jwt.encode(
        claims_of(return_path="//evil.example"), key_of("other"), algorithm="HS256"
    )
    changed = f"{header}.{other_claims.split('.')[1]}.{signature}"

    assert seal.unseal(changed, now=START) is None


def test_refuses_a_seal_without_a_signature(seal: JwtSignInSeal) -> None:
    unsigned = jwt.encode(claims_of(), key="", algorithm="none")

    assert seal.unseal(unsigned, now=START) is None


@pytest.mark.parametrize("value", ["", "not a seal", "a.b.c", "....."])
def test_refuses_a_malformed_seal(seal: JwtSignInSeal, value: str) -> None:
    assert seal.unseal(value, now=START) is None


@pytest.mark.parametrize("name", ["state", "nonce", "verifier", "persistent", "return_path", "exp"])
def test_refuses_a_seal_without_one_of_its_claims(seal: JwtSignInSeal, name: str) -> None:
    sealed = jwt.encode(claims_of(**{name: None}), key_of(SECRET), algorithm="HS256")

    assert seal.unseal(sealed, now=START) is None


@pytest.mark.parametrize(
    "changes",
    [
        {"state": 12},
        {"nonce": ["n"]},
        {"verifier": 1.5},
        {"return_path": {"a": 1}},
        {"persistent": "yes"},
    ],
)
def test_refuses_a_seal_of_other_types(seal: JwtSignInSeal, changes: dict[str, Any]) -> None:
    sealed = jwt.encode(claims_of(**changes), key_of(SECRET), algorithm="HS256")

    assert seal.unseal(sealed, now=START) is None


def test_refuses_an_expiry_that_is_not_a_number(seal: JwtSignInSeal) -> None:
    sealed = jwt.encode(claims_of(exp="tomorrow"), key_of(SECRET), algorithm="HS256")

    assert seal.unseal(sealed, now=START) is None
