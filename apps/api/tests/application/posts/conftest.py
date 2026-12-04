"""Doubles shared by the tests of the use cases of the posts."""

import pytest

from tests.application.auth.fakes import FakeUser
from tests.application.posts.fakes import FakePostServices

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, admin of Maison Lumen."""


@pytest.fixture
def fakes() -> FakePostServices:
    """Doubles of the test, with the account of Camille Roux, admin of Maison Lumen."""
    fakes = FakePostServices()
    fakes.auth.accounts.add_user(email=CAMILLE_EMAIL)
    return fakes


@pytest.fixture
def camille(fakes: FakePostServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.auth.accounts.users[CAMILLE_EMAIL]
