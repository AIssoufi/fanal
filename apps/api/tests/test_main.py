"""Tests of the assembly of the application: error tracking and CORS."""

from http import HTTPStatus
from typing import Any

import pytest
from fastapi.testclient import TestClient

from fanal import main
from fanal.main import create_app
from fanal.settings import Settings

WEB_ORIGIN = "https://fanal.issoufi.fr"
"""Origin of the web app in production."""

OTHER_ORIGIN = "https://example.com"
"""Origin of a site that is not the web app."""


def test_starts_error_tracking_with_the_settings(
    monkeypatch: pytest.MonkeyPatch, settings: Settings
) -> None:
    calls: list[dict[str, Any]] = []
    monkeypatch.setattr(main, "start_error_tracking", lambda **options: calls.append(options))
    settings.sentry_dsn = "https://public-key@o1.ingest.sentry.io/1"
    settings.sentry_environment = "production"

    app = create_app(settings)

    assert calls == [
        {
            "dsn": "https://public-key@o1.ingest.sentry.io/1",
            "environment": "production",
            "version": app.version,
        }
    ]


def test_answers_an_allowed_origin(settings: Settings) -> None:
    settings.cors_origins = [WEB_ORIGIN]
    with TestClient(create_app(settings)) as client:
        response = client.get("/health", headers={"Origin": WEB_ORIGIN})

    assert response.status_code == HTTPStatus.OK
    assert response.headers["access-control-allow-origin"] == WEB_ORIGIN
    assert response.headers["access-control-allow-credentials"] == "true"


def test_accepts_the_preflight_of_an_allowed_origin(settings: Settings) -> None:
    settings.cors_origins = [WEB_ORIGIN]
    with TestClient(create_app(settings)) as client:
        response = client.options(
            "/health",
            headers={"Origin": WEB_ORIGIN, "Access-Control-Request-Method": "GET"},
        )

    assert response.status_code == HTTPStatus.OK
    assert response.headers["access-control-allow-origin"] == WEB_ORIGIN


def test_refuses_the_preflight_of_another_origin(settings: Settings) -> None:
    settings.cors_origins = [WEB_ORIGIN]
    with TestClient(create_app(settings)) as client:
        response = client.options(
            "/health",
            headers={"Origin": OTHER_ORIGIN, "Access-Control-Request-Method": "GET"},
        )

    assert response.status_code == HTTPStatus.BAD_REQUEST
    assert "access-control-allow-origin" not in response.headers


def test_exposes_the_wait_of_a_refusal_to_an_allowed_origin(settings: Settings) -> None:
    settings.cors_origins = [WEB_ORIGIN]
    with TestClient(create_app(settings)) as client:
        response = client.get("/health", headers={"Origin": WEB_ORIGIN})

    assert response.headers["access-control-expose-headers"] == "Retry-After"


@pytest.mark.parametrize("origin", [WEB_ORIGIN, OTHER_ORIGIN])
def test_allows_no_origin_by_default(client: TestClient, origin: str) -> None:
    response = client.get("/health", headers={"Origin": origin})

    assert response.status_code == HTTPStatus.OK
    assert "access-control-allow-origin" not in response.headers
