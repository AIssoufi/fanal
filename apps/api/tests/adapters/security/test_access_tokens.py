"""Tests of the access tokens, signed JSON Web Tokens."""

import uuid
from datetime import UTC, datetime, timedelta

import jwt
import pytest

from fanal.adapters.security.access_tokens import (
    ALGORITHM,
    ISSUER,
    InvalidAccessTokenError,
    JwtAccessTokens,
)

SECRET = "0" * 64
"""Signing key of the tests."""

USER_ID = uuid.UUID("6d1f0a52-3c7e-4d8b-9a41-2f5e8c7b1d03")
"""User of the tokens of the tests."""

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time the tokens of the tests are issued."""


@pytest.fixture
def tokens() -> JwtAccessTokens:
    """Signer of the tests."""
    return JwtAccessTokens(secret=SECRET)


def test_issues_a_token_of_the_user_for_15_minutes(tokens: JwtAccessTokens) -> None:
    claims = jwt.decode(
        tokens.issue(user_id=USER_ID, now=NOW),
        SECRET,
        algorithms=[ALGORITHM],
        options={"verify_exp": False},
    )

    assert claims == {
        "sub": str(USER_ID),
        "iat": int(NOW.timestamp()),
        "exp": int((NOW + timedelta(minutes=15)).timestamp()),
        "iss": ISSUER,
    }


@pytest.mark.parametrize("age", [timedelta(0), timedelta(minutes=14, seconds=59)])
def test_reads_a_token_before_it_expires(tokens: JwtAccessTokens, age: timedelta) -> None:
    token = tokens.issue(user_id=USER_ID, now=NOW)

    assert tokens.read(token, now=NOW + age) == USER_ID


@pytest.mark.parametrize("age", [timedelta(minutes=15), timedelta(days=1)])
def test_refuses_an_expired_token(tokens: JwtAccessTokens, age: timedelta) -> None:
    token = tokens.issue(user_id=USER_ID, now=NOW)

    with pytest.raises(InvalidAccessTokenError, match="expired"):
        tokens.read(token, now=NOW + age)


def test_refuses_a_token_signed_with_another_key(tokens: JwtAccessTokens) -> None:
    forged = JwtAccessTokens(secret="1" * 64).issue(user_id=USER_ID, now=NOW)

    with pytest.raises(InvalidAccessTokenError):
        tokens.read(forged, now=NOW)


def test_refuses_an_unsigned_token(tokens: JwtAccessTokens) -> None:
    claims = {"sub": str(USER_ID), "iat": 0, "exp": 2**40, "iss": ISSUER}
    unsigned = jwt.encode(claims, key=None, algorithm="none")

    with pytest.raises(InvalidAccessTokenError):
        tokens.read(unsigned, now=NOW)


@pytest.mark.parametrize(
    "claims",
    [
        {"sub": str(USER_ID), "iat": 0, "exp": 2**40, "iss": "someone-else"},
        {"sub": str(USER_ID), "iat": 0, "exp": 2**40},
        {"sub": "not-a-uuid", "iat": 0, "exp": 2**40, "iss": ISSUER},
        {"iat": 0, "exp": 2**40, "iss": ISSUER},
        {"sub": str(USER_ID), "iat": 0, "iss": ISSUER},
        {"sub": str(USER_ID), "iat": 0, "exp": "tomorrow", "iss": ISSUER},
    ],
)
def test_refuses_a_token_with_wrong_or_missing_claims(
    tokens: JwtAccessTokens, claims: dict[str, object]
) -> None:
    token = jwt.encode(claims, SECRET, algorithm=ALGORITHM)

    with pytest.raises(InvalidAccessTokenError):
        tokens.read(token, now=NOW)


@pytest.mark.parametrize("token", ["", "not-a-token", "a.b.c"])
def test_refuses_a_malformed_token(tokens: JwtAccessTokens, token: str) -> None:
    with pytest.raises(InvalidAccessTokenError):
        tokens.read(token, now=NOW)
