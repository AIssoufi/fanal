"""Doubles shared by the tests of the use cases of the team."""

import pytest

from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeUser
from tests.application.team.fakes import FakeTeamServices, workspace_of

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, admin of Maison Lumen."""

HUGO_EMAIL = "hugo@maisonlumen.fr"
"""Address of Hugo Martin, editor of Maison Lumen whose posts go through a review."""


@pytest.fixture
def fakes() -> FakeTeamServices:
    """Doubles of the test, with the team of the Accounts mockup: Camille Roux, admin, and Hugo
    Martin, editor whose posts go through a review."""
    fakes = FakeTeamServices()
    camille = fakes.auth.accounts.add_user(email=CAMILLE_EMAIL)
    fakes.add_member(
        email=HUGO_EMAIL, workspace_id=workspace_of(camille), role=Role.EDITOR, requires_review=True
    )
    return fakes


@pytest.fixture
def camille(fakes: FakeTeamServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.auth.accounts.users[CAMILLE_EMAIL]


@pytest.fixture
def hugo(fakes: FakeTeamServices) -> FakeUser:
    """Hugo Martin, editor of Maison Lumen whose posts go through a review."""
    return fakes.auth.accounts.users[HUGO_EMAIL]
