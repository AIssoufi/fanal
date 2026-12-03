"""Shared pytest fixtures."""

from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient

from fanal.main import create_app


@pytest.fixture
def client() -> Iterator[TestClient]:
    """HTTP client bound to a fresh instance of the application."""
    with TestClient(create_app()) as test_client:
        yield test_client
