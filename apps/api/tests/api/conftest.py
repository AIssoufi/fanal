"""Fixtures of the tests of the routes: an application whose use cases run on in-memory doubles.

The tests of `tests/api/auth/test_database.py` run the same routes on Postgres.
"""

from collections.abc import Iterator
from dataclasses import replace

import pytest
from fastapi.testclient import TestClient

from fanal.api.auth.dependencies import get_auth_services
from fanal.main import create_app
from fanal.settings import Settings
from tests.api.utils import BASE_URL
from tests.application.auth.fakes import FakeServices


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the test, without any account."""
    return FakeServices()


@pytest.fixture
def auth_client(settings: Settings, fakes: FakeServices) -> Iterator[TestClient]:
    """Client of an application whose use cases run on the doubles, and which reads the access
    tokens that they issue."""
    app = create_app(settings)
    app.dependency_overrides[get_auth_services] = lambda: fakes.services
    app.state.resources = replace(
        app.state.resources, access_tokens=fakes.access_tokens, clock=fakes.clock
    )
    with TestClient(app, base_url=BASE_URL) as client:
        yield client
