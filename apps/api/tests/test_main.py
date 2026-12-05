"""Tests of the assembly of the application: error tracking, CORS and the key of the tokens of
the networks."""

import logging
from http import HTTPStatus
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr

from fanal import main
from fanal.adapters.security.token_cipher import FernetTokenCipher, draw_token_key
from fanal.api.auth.dependencies import get_auth_services
from fanal.domain.attempts import ATTEMPT_LIMITS, AttemptKind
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


def test_encrypts_the_tokens_with_the_key_of_the_settings(settings: Settings) -> None:
    key = draw_token_key()
    keyed = settings.model_copy(update={"token_encryption_key": SecretStr(key)})

    cipher = create_app(keyed).state.resources.token_cipher

    assert FernetTokenCipher(key).decrypt(cipher.encrypt("token")) == "token"


def test_draws_a_key_of_the_tokens_without_one(
    settings: Settings, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.WARNING, logger="fanal.main")

    first = create_app(settings).state.resources.token_cipher
    second = create_app(settings).state.resources.token_cipher

    sealed = first.encrypt("token")
    assert first.decrypt(sealed) == "token"
    with pytest.raises(ValueError, match="not encrypted with this key"):
        second.decrypt(sealed)
    assert any("TOKEN_ENCRYPTION_KEY is not set" in record.message for record in caplog.records)


def test_warns_of_no_key_of_the_tokens_when_one_is_set(
    settings: Settings, caplog: pytest.LogCaptureFixture
) -> None:
    caplog.set_level(logging.WARNING, logger="fanal.main")
    keyed = settings.model_copy(update={"token_encryption_key": SecretStr(draw_token_key())})

    create_app(keyed)

    assert not any("TOKEN_ENCRYPTION_KEY" in record.message for record in caplog.records)


def test_limits_the_sign_ups_to_five_an_hour_by_default(settings: Settings) -> None:
    resources = create_app(settings).state.resources

    assert resources.attempt_limits == ATTEMPT_LIMITS
    assert resources.attempt_limits[AttemptKind.SIGNUP_BY_IP].count == 5


def test_hands_the_sign_ups_of_the_settings_to_the_use_cases(settings: Settings) -> None:
    raised = settings.model_copy(update={"signups_per_hour": 200})
    resources = create_app(raised).state.resources

    services = get_auth_services(session=object(), resources=resources)  # type: ignore[arg-type]

    assert services.attempt_limits[AttemptKind.SIGNUP_BY_IP].count == 200
    assert services.attempt_limits[AttemptKind.LOGIN_FAILURE_BY_EMAIL].count == 5
