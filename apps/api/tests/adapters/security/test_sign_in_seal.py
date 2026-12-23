"""Tests of the seals of a sign-in with Google, and of the address that it hands to the step of
the sign-up: what the cookie carries comes back as it was, and nothing else comes back at all."""

import hmac
import uuid
from dataclasses import replace
from datetime import timedelta
from typing import Any

import jwt
import pytest

from fanal.adapters.security.sign_in_seal import (
    SEAL_PURPOSE,
    SIGN_UP_SEAL_PURPOSE,
    JwtSignInSeal,
    JwtSignUpSeal,
)
from fanal.application.auth.ports import PendingGoogleSignIn, PendingGoogleSignUp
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


def key_of(secret: str, purpose: bytes = SEAL_PURPOSE) -> str:
    """Return the key that a seal derives from a secret."""
    return hmac.new(secret.encode(), purpose, "sha256").hexdigest()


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


def test_gives_back_the_account_that_signs_in_again(seal: JwtSignInSeal) -> None:
    pending = replace(PENDING, email="camille@maisonlumen.fr")

    assert seal.unseal(seal.seal(pending), now=START) == pending


def test_seals_no_address_for_any_account(seal: JwtSignInSeal) -> None:
    claims = jwt.decode(
        seal.seal(PENDING), key_of(SECRET), algorithms=["HS256"], options={"verify_exp": False}
    )

    assert "email" not in claims


def test_reads_a_seal_without_an_address_as_one_for_any_account(seal: JwtSignInSeal) -> None:
    # A seal from before the dialog of an account without a password holds no `email`.
    sealed = jwt.encode(claims_of(), key_of(SECRET), algorithm="HS256")

    unsealed = seal.unseal(sealed, now=START)

    assert unsealed == PENDING
    assert unsealed is not None
    assert unsealed.email is None


def test_gives_back_the_user_who_deletes_their_account(seal: JwtSignInSeal) -> None:
    pending = replace(
        PENDING, email="camille@maisonlumen.fr", deleting_user_id=uuid.UUID(int=0x263)
    )

    assert seal.unseal(seal.seal(pending), now=START) == pending


def test_reads_a_seal_without_a_user_to_delete_as_a_sign_in(seal: JwtSignInSeal) -> None:
    unsealed = seal.unseal(seal.seal(PENDING), now=START)

    assert unsealed is not None
    assert unsealed.deleting_user_id is None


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
        {"email": 7},
        {"email": ["camille@maisonlumen.fr"]},
        {"deleting_user_id": 263},
        {"deleting_user_id": ""},
        {"deleting_user_id": "camille"},
    ],
)
def test_refuses_a_seal_of_other_types(seal: JwtSignInSeal, changes: dict[str, Any]) -> None:
    sealed = jwt.encode(claims_of(**changes), key_of(SECRET), algorithm="HS256")

    assert seal.unseal(sealed, now=START) is None


def test_refuses_an_expiry_that_is_not_a_number(seal: JwtSignInSeal) -> None:
    sealed = jwt.encode(claims_of(exp="tomorrow"), key_of(SECRET), algorithm="HS256")

    assert seal.unseal(sealed, now=START) is None


SIGN_UP = PendingGoogleSignUp(
    email="jade.morel@gmail.com",
    name="Jade Morel",
    persistent=True,
    expires_at=START + timedelta(minutes=30),
)
"""An address that Google verified without an account, which expires thirty minutes after
`START`."""


def sign_up_claims_of(**changes: Any) -> dict[str, Any]:
    """Return the claims of the seal of `SIGN_UP`, with some changed; `None` drops one."""
    claims = {
        "email": SIGN_UP.email,
        "name": SIGN_UP.name,
        "persistent": SIGN_UP.persistent,
        "exp": int(SIGN_UP.expires_at.timestamp()),
        **changes,
    }
    return {name: value for name, value in claims.items() if value is not None}


def sealed_sign_up(**changes: Any) -> str:
    """Return a seal of a sign-up signed with the key of the API of the tests."""
    key = key_of(SECRET, SIGN_UP_SEAL_PURPOSE)
    return jwt.encode(sign_up_claims_of(**changes), key, algorithm="HS256")


@pytest.fixture
def sign_up_seal() -> JwtSignUpSeal:
    """Seal of the sign-ups of the API of the tests."""
    return JwtSignUpSeal(secret=SECRET)


def test_gives_back_the_pending_sign_up(sign_up_seal: JwtSignUpSeal) -> None:
    assert sign_up_seal.unseal(sign_up_seal.seal(SIGN_UP), now=START) == SIGN_UP


def test_gives_back_a_sign_up_without_a_name(sign_up_seal: JwtSignUpSeal) -> None:
    pending = replace(SIGN_UP, name=None)

    sealed = sign_up_seal.seal(pending)

    assert "name" not in jwt.decode(sealed, options={"verify_signature": False})
    assert sign_up_seal.unseal(sealed, now=START) == pending


def test_gives_back_a_sign_up_until_its_last_second(sign_up_seal: JwtSignUpSeal) -> None:
    last_second = SIGN_UP.expires_at - timedelta(seconds=1)

    assert sign_up_seal.unseal(sign_up_seal.seal(SIGN_UP), now=last_second) == SIGN_UP
    assert sign_up_seal.unseal(sign_up_seal.seal(SIGN_UP), now=SIGN_UP.expires_at) is None


def test_never_reads_a_seal_of_a_sign_in_as_a_sign_up(
    seal: JwtSignInSeal, sign_up_seal: JwtSignUpSeal
) -> None:
    sealed_sign_in = seal.seal(PENDING)
    sealed = sign_up_seal.seal(SIGN_UP)

    assert sign_up_seal.unseal(sealed_sign_in, now=START) is None
    assert seal.unseal(sealed, now=START) is None


def test_refuses_a_sign_up_of_another_secret(sign_up_seal: JwtSignUpSeal) -> None:
    sealed = JwtSignUpSeal(secret=OTHER_SECRET).seal(SIGN_UP)

    assert sign_up_seal.unseal(sealed, now=START) is None


def test_refuses_a_changed_sign_up(sign_up_seal: JwtSignUpSeal) -> None:
    header, _claims, signature = sign_up_seal.seal(SIGN_UP).split(".")
    forged = jwt.encode(sign_up_claims_of(email="camille@maisonlumen.fr"), "x" * 32)
    _forged_header, forged_claims, _forged_signature = forged.split(".")

    assert sign_up_seal.unseal(f"{header}.{forged_claims}.{signature}", now=START) is None


@pytest.mark.parametrize("value", ["", "not a seal", "a.b.c", "....."])
def test_refuses_a_malformed_sign_up(sign_up_seal: JwtSignUpSeal, value: str) -> None:
    assert sign_up_seal.unseal(value, now=START) is None


@pytest.mark.parametrize("name", ["email", "persistent", "exp"])
def test_refuses_a_sign_up_without_one_of_its_claims(
    sign_up_seal: JwtSignUpSeal, name: str
) -> None:
    assert sign_up_seal.unseal(sealed_sign_up(**{name: None}), now=START) is None


@pytest.mark.parametrize(
    "changes",
    [
        {"email": 12},
        {"email": ["jade.morel@gmail.com"]},
        {"name": 3.5},
        {"name": {"given": "Jade"}},
        {"persistent": "yes"},
        {"exp": "tomorrow"},
    ],
)
def test_refuses_a_sign_up_of_other_types(
    sign_up_seal: JwtSignUpSeal, changes: dict[str, Any]
) -> None:
    assert sign_up_seal.unseal(sealed_sign_up(**changes), now=START) is None
