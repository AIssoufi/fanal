"""Tests of the Argon2id hashing of the passwords."""

import pytest
from argon2 import Type
from argon2.profiles import CHEAPEST

from fanal.adapters.security.passwords import DEFAULT_PARAMETERS, Argon2PasswordHasher

pytestmark = pytest.mark.anyio

PASSWORD = "Lanterne2026"  # noqa: S105 (password of the tests)
"""Password of the tests."""


@pytest.fixture
def hasher() -> Argon2PasswordHasher:
    """Hasher with the cheapest settings, so that the tests run fast."""
    return Argon2PasswordHasher(CHEAPEST)


def test_uses_argon2id_with_the_settings_of_rfc_9106() -> None:
    assert DEFAULT_PARAMETERS.type is Type.ID
    assert (DEFAULT_PARAMETERS.time_cost, DEFAULT_PARAMETERS.memory_cost) == (3, 64 * 1024)


async def test_hashes_with_argon2id_and_a_random_salt(hasher: Argon2PasswordHasher) -> None:
    first = await hasher.hash(PASSWORD)
    second = await hasher.hash(PASSWORD)

    assert first.startswith("$argon2id$")
    assert PASSWORD not in first
    assert first != second


async def test_accepts_the_right_password(hasher: Argon2PasswordHasher) -> None:
    password_hash = await hasher.hash(PASSWORD)

    assert await hasher.verify(password_hash=password_hash, password=PASSWORD)


@pytest.mark.parametrize("attempt", ["lanterne2026", "Lanterne2026 ", "", "Lanterne2027"])
async def test_refuses_another_password(hasher: Argon2PasswordHasher, attempt: str) -> None:
    password_hash = await hasher.hash(PASSWORD)

    assert not await hasher.verify(password_hash=password_hash, password=attempt)


@pytest.mark.parametrize("password_hash", ["", "not-a-hash", "$argon2id$v=19$broken"])
async def test_refuses_an_unreadable_hash(hasher: Argon2PasswordHasher, password_hash: str) -> None:
    assert not await hasher.verify(password_hash=password_hash, password=PASSWORD)


async def test_refuses_without_a_hash_after_checking_a_dummy_one(
    hasher: Argon2PasswordHasher,
) -> None:
    assert not await hasher.verify(password_hash=None, password=PASSWORD)
    assert not await hasher.verify(password_hash=None, password=PASSWORD)


async def test_asks_to_rehash_a_hash_of_other_settings(hasher: Argon2PasswordHasher) -> None:
    current = await hasher.hash(PASSWORD)
    stronger = Argon2PasswordHasher(DEFAULT_PARAMETERS)

    assert not hasher.needs_rehash(current)
    assert stronger.needs_rehash(current)


def test_asks_to_rehash_an_unreadable_hash(hasher: Argon2PasswordHasher) -> None:
    assert hasher.needs_rehash("not-a-hash")
