"""Tests of the health check route."""

from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient


def test_health_returns_ok(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == HTTPStatus.OK
    assert response.headers["content-type"] == "application/json"
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize("method", ["POST", "PUT", "PATCH", "DELETE"])
def test_health_rejects_other_methods(client: TestClient, method: str) -> None:
    response = client.request(method, "/health")

    assert response.status_code == HTTPStatus.METHOD_NOT_ALLOWED


def test_health_ignores_query_parameters(client: TestClient) -> None:
    response = client.get("/health", params={"verbose": "true"})

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {"status": "ok"}


def test_unknown_route_returns_not_found(client: TestClient) -> None:
    response = client.get("/healthz")

    assert response.status_code == HTTPStatus.NOT_FOUND


def test_health_is_documented_in_openapi(client: TestClient) -> None:
    schema = client.get("/openapi.json").json()

    operation = schema["paths"]["/health"]["get"]
    assert operation["summary"] == "Check that the API is running"
    assert operation["tags"] == ["health"]
    assert schema["components"]["schemas"]["HealthResponse"]["examples"] == [{"status": "ok"}]
