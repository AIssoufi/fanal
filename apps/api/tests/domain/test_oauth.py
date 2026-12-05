"""Tests of the rules of the OAuth connection of a social account."""

import pytest

from fanal.domain.oauth import code_challenge_of

RFC_VERIFIER = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"
"""Verifier of the example of RFC 7636, appendix B."""

RFC_CHALLENGE = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"
"""S256 challenge of that verifier, as RFC 7636 gives it."""

CHALLENGE_LENGTH = 43
"""Characters of a SHA-256 in base64url without padding."""


def test_hashes_the_verifier_as_rfc_7636_does() -> None:
    assert code_challenge_of(RFC_VERIFIER) == RFC_CHALLENGE


@pytest.mark.parametrize("verifier", ["", "a", "~" * 128, RFC_VERIFIER + "x"])
def test_a_challenge_is_a_sha_256_in_base64url_without_padding(verifier: str) -> None:
    challenge = code_challenge_of(verifier)

    assert len(challenge) == CHALLENGE_LENGTH
    assert "=" not in challenge
    assert set(challenge) <= set("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_")


def test_two_verifiers_give_two_challenges() -> None:
    assert code_challenge_of(RFC_VERIFIER) != code_challenge_of(RFC_VERIFIER.upper())


def test_refuses_a_verifier_outside_ascii() -> None:
    with pytest.raises(UnicodeEncodeError):
        code_challenge_of("vérificateur")
