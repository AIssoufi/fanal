"""Tests of the encryption of the tokens of the networks with Fernet."""

import pytest
from cryptography.fernet import Fernet

from fanal.adapters.security.token_cipher import FernetTokenCipher, draw_token_key

TOKEN = "network-token-ü"  # noqa: S105 (token of the tests)
"""Token of a network, with a letter outside ASCII."""


def test_decrypts_what_it_encrypted() -> None:
    cipher = FernetTokenCipher(draw_token_key())

    sealed = cipher.encrypt(TOKEN)

    assert TOKEN.encode() not in sealed
    assert cipher.decrypt(sealed) == TOKEN


def test_encrypts_a_value_differently_each_time() -> None:
    cipher = FernetTokenCipher(draw_token_key())

    assert cipher.encrypt(TOKEN) != cipher.encrypt(TOKEN)


def test_encrypts_an_empty_value() -> None:
    cipher = FernetTokenCipher(draw_token_key())

    assert cipher.decrypt(cipher.encrypt("")) == ""


def test_refuses_a_value_of_another_key() -> None:
    sealed = FernetTokenCipher(draw_token_key()).encrypt(TOKEN)

    with pytest.raises(ValueError, match="not encrypted with this key"):
        FernetTokenCipher(draw_token_key()).decrypt(sealed)


@pytest.mark.parametrize("value", [b"", b"altered", b"gAAAAA"])
def test_refuses_a_value_that_it_did_not_encrypt(value: bytes) -> None:
    with pytest.raises(ValueError, match="not encrypted with this key"):
        FernetTokenCipher(draw_token_key()).decrypt(value)


def test_refuses_an_altered_value() -> None:
    cipher = FernetTokenCipher(draw_token_key())
    sealed = bytearray(cipher.encrypt(TOKEN))
    sealed[-5] ^= 1

    with pytest.raises(ValueError, match="not encrypted with this key"):
        cipher.decrypt(bytes(sealed))


@pytest.mark.parametrize("key", ["", "short", "x" * 44])
def test_refuses_a_key_that_is_not_32_bytes_in_base64url(key: str) -> None:
    with pytest.raises(ValueError, match="32 url-safe base64-encoded bytes"):
        FernetTokenCipher(key)


def test_draws_a_new_fernet_key_each_time() -> None:
    first, second = draw_token_key(), draw_token_key()

    assert first != second
    Fernet(first.encode())
