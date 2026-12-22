"""Tests of the settings of the API, read from the environment and the `.env` file."""

from pathlib import Path

import pytest
from cryptography.fernet import Fernet
from pydantic import ValidationError

from fanal.settings import Settings

VARIABLES = (
    "DATABASE_URL",
    "SENTRY_DSN",
    "SENTRY_ENVIRONMENT",
    "CORS_ORIGINS",
    "WEB_APP_URL",
    "MEDIA_FOLDER",
    "INTERNAL_SECRET",
    "SCHEDULER_AUDIENCE",
    "SCHEDULER_SERVICE_ACCOUNT",
    "TOKEN_ENCRYPTION_KEY",
    "SIGNUPS_PER_HOUR",
    "RESEND_API_KEY",
    "CLOUD_TASKS_QUEUE",
    "DISPATCH_URL",
    "R2_ENDPOINT",
    "R2_BUCKET",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_PUBLIC_URL",
)
"""Environment variables that the settings read."""

R2_VARIABLES = {
    "R2_ENDPOINT": "https://account.r2.cloudflarestorage.com",
    "R2_BUCKET": "fanal-media",
    "R2_ACCESS_KEY_ID": "test-key-id",
    "R2_SECRET_ACCESS_KEY": "test-secret-key",
    "R2_PUBLIC_URL": "https://media.fanal.issoufi.fr",
}
"""Settings of R2, with values made up for the tests."""

TOKEN_KEY = Fernet.generate_key().decode()
"""Key of the tokens of the networks, drawn for the tests."""

DSN = "https://public-key@o1.ingest.sentry.io/1"
"""A DSN in the format of Sentry, which points to no real project."""

DATABASE_URL = "postgresql+psycopg://fanal:fanal@localhost:5432/fanal"
"""URL of the local database of docker compose."""


@pytest.fixture(autouse=True)
def clear_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    for variable in VARIABLES:
        monkeypatch.delenv(variable, raising=False)


def test_defaults_without_any_variable() -> None:
    settings = Settings(_env_file=None)

    assert settings.database_url is None
    assert settings.sentry_dsn is None
    assert settings.sentry_environment == "development"
    assert settings.cors_origins == []
    assert settings.web_app_url == "http://localhost:5173"
    assert settings.media_folder == Path("uploads")
    assert settings.signups_per_hour == 5
    assert settings.resend_api_key is None
    assert settings.r2_endpoint is None
    assert settings.r2_secret_access_key is None


def test_reads_the_environment(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", DATABASE_URL)
    monkeypatch.setenv("SENTRY_DSN", DSN)
    monkeypatch.setenv("SENTRY_ENVIRONMENT", "production")
    monkeypatch.setenv("CORS_ORIGINS", "https://fanal.issoufi.fr")
    monkeypatch.setenv("WEB_APP_URL", "https://fanal.issoufi.fr")
    monkeypatch.setenv("MEDIA_FOLDER", "/var/lib/fanal/media")

    settings = Settings(_env_file=None)

    assert settings.database_url == DATABASE_URL
    assert settings.sentry_dsn == DSN
    assert settings.sentry_environment == "production"
    assert settings.cors_origins == ["https://fanal.issoufi.fr"]
    assert settings.web_app_url == "https://fanal.issoufi.fr"
    assert settings.media_folder == Path("/var/lib/fanal/media")


@pytest.mark.parametrize("value", ["https://fanal.issoufi.fr/", " https://fanal.issoufi.fr// "])
def test_drops_the_trailing_slash_of_the_web_app(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("WEB_APP_URL", value)

    assert Settings(_env_file=None).web_app_url == "https://fanal.issoufi.fr"


@pytest.mark.parametrize("value", ["", "   "])
def test_refuses_a_blank_web_app(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("WEB_APP_URL", value)

    with pytest.raises(ValidationError):
        Settings(_env_file=None)


@pytest.mark.parametrize("value", ["", "   ", "\t\n"])
def test_reads_a_blank_dsn_as_no_dsn(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("SENTRY_DSN", value)

    assert Settings(_env_file=None).sentry_dsn is None


@pytest.mark.parametrize("value", ["", "   ", "\t\n"])
def test_reads_a_blank_database_url_as_none(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("DATABASE_URL", value)

    assert Settings(_env_file=None).database_url is None


@pytest.mark.parametrize(
    ("value", "origins"),
    [
        ("http://localhost:5173", ["http://localhost:5173"]),
        (
            " http://localhost:5173 , https://fanal.issoufi.fr/ ",
            ["http://localhost:5173", "https://fanal.issoufi.fr"],
        ),
        ("http://localhost:5173,,", ["http://localhost:5173"]),
        ("", []),
        (" , ", []),
    ],
)
def test_splits_the_origins_on_commas(
    monkeypatch: pytest.MonkeyPatch, value: str, origins: list[str]
) -> None:
    monkeypatch.setenv("CORS_ORIGINS", value)

    assert Settings(_env_file=None).cors_origins == origins


def test_keeps_origins_given_as_a_list() -> None:
    settings = Settings(_env_file=None, cors_origins=["https://fanal.issoufi.fr"])

    assert settings.cors_origins == ["https://fanal.issoufi.fr"]


def test_reads_the_env_file_under_the_environment(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    env_file = tmp_path / ".env"
    env_file.write_text(
        "SENTRY_ENVIRONMENT=preview\nCORS_ORIGINS=http://localhost:5173\nRESEND_API_KEY=x\n",
        encoding="utf-8",
    )
    monkeypatch.setenv("SENTRY_ENVIRONMENT", "production")

    settings = Settings(_env_file=env_file)

    assert settings.sentry_environment == "production"
    assert settings.cors_origins == ["http://localhost:5173"]


INTERNAL_SECRET = "d0e1f2a3b4c5d6e7f8091a2b3c4d5e6f"  # noqa: S105 (secret of the tests)
"""Shared secret of 32 characters, the fewest allowed."""

SCHEDULER_AUDIENCE = "https://api.fanal.issoufi.fr"
"""Audience of the tokens of Cloud Scheduler."""

SCHEDULER_SERVICE_ACCOUNT = "fanal-scheduler@fanal-demo.iam.gserviceaccount.com"
"""Service account of Cloud Scheduler."""


def test_lets_nobody_call_the_internal_routes_by_default() -> None:
    settings = Settings(_env_file=None)

    assert settings.internal_secret is None
    assert settings.scheduler_audience is None
    assert settings.scheduler_service_account is None


def test_reads_the_callers_of_the_internal_routes(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("INTERNAL_SECRET", INTERNAL_SECRET)
    monkeypatch.setenv("SCHEDULER_AUDIENCE", SCHEDULER_AUDIENCE)
    monkeypatch.setenv("SCHEDULER_SERVICE_ACCOUNT", SCHEDULER_SERVICE_ACCOUNT)

    settings = Settings(_env_file=None)

    assert settings.internal_secret is not None
    assert settings.internal_secret.get_secret_value() == INTERNAL_SECRET
    assert INTERNAL_SECRET not in repr(settings)
    assert settings.scheduler_audience == SCHEDULER_AUDIENCE
    assert settings.scheduler_service_account == SCHEDULER_SERVICE_ACCOUNT


@pytest.mark.parametrize("value", ["", "   "])
def test_reads_blank_callers_as_none(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    for variable in ("INTERNAL_SECRET", "SCHEDULER_AUDIENCE", "SCHEDULER_SERVICE_ACCOUNT"):
        monkeypatch.setenv(variable, value)

    settings = Settings(_env_file=None)

    assert settings.internal_secret is None
    assert settings.scheduler_audience is None
    assert settings.scheduler_service_account is None


def test_refuses_a_short_internal_secret(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("INTERNAL_SECRET", INTERNAL_SECRET[:-1])

    with pytest.raises(ValidationError, match="internal_secret"):
        Settings(_env_file=None)


@pytest.mark.parametrize(
    "variable", ["SCHEDULER_AUDIENCE", "SCHEDULER_SERVICE_ACCOUNT"], ids=["audience", "account"]
)
def test_refuses_half_of_cloud_scheduler(monkeypatch: pytest.MonkeyPatch, variable: str) -> None:
    monkeypatch.setenv(variable, SCHEDULER_AUDIENCE)

    with pytest.raises(ValidationError, match="together"):
        Settings(_env_file=None)


CLOUD_TASKS_QUEUE = "projects/fanal-demo/locations/europe-west1/queues/fanal-dispatch"
"""Queue of Cloud Tasks of production."""

RUN_APP_DISPATCH_URL = "https://fanal-api-973626744826.europe-west1.run.app/internal/dispatch"
"""Address of the dispatcher on the Cloud Run service."""


def test_reads_the_queue_of_cloud_tasks(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CLOUD_TASKS_QUEUE", CLOUD_TASKS_QUEUE)
    monkeypatch.setenv("SCHEDULER_AUDIENCE", SCHEDULER_AUDIENCE)
    monkeypatch.setenv("SCHEDULER_SERVICE_ACCOUNT", SCHEDULER_SERVICE_ACCOUNT)

    assert Settings(_env_file=None).cloud_tasks_queue == CLOUD_TASKS_QUEUE


@pytest.mark.parametrize("value", ["", "   "])
def test_reads_a_blank_queue_as_none(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("CLOUD_TASKS_QUEUE", value)
    monkeypatch.setenv("DISPATCH_URL", value)

    settings = Settings(_env_file=None)

    assert settings.cloud_tasks_queue is None
    assert settings.dispatch_url is None


def test_reads_the_address_that_the_tasks_call(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DISPATCH_URL", RUN_APP_DISPATCH_URL)

    assert Settings(_env_file=None).dispatch_url == RUN_APP_DISPATCH_URL


def test_refuses_a_queue_without_cloud_scheduler(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("CLOUD_TASKS_QUEUE", CLOUD_TASKS_QUEUE)

    with pytest.raises(ValidationError, match="CLOUD_TASKS_QUEUE"):
        Settings(_env_file=None)


def test_reads_the_key_of_the_tokens(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", TOKEN_KEY)

    settings = Settings(_env_file=None)

    assert settings.token_encryption_key is not None
    assert settings.token_encryption_key.get_secret_value() == TOKEN_KEY
    assert TOKEN_KEY not in repr(settings)


@pytest.mark.parametrize("value", ["", "   "])
def test_reads_a_blank_key_of_the_tokens_as_none(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", value)

    assert Settings(_env_file=None).token_encryption_key is None


def test_reads_the_key_of_resend_without_showing_it(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("RESEND_API_KEY", "re_test_key")

    settings = Settings(_env_file=None)

    assert settings.resend_api_key is not None
    assert settings.resend_api_key.get_secret_value() == "re_test_key"
    assert "re_test_key" not in repr(settings)


@pytest.mark.parametrize("value", ["", "   "])
def test_reads_a_blank_key_of_resend_as_none(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    monkeypatch.setenv("RESEND_API_KEY", value)

    assert Settings(_env_file=None).resend_api_key is None


HEARTBEAT_URL = "https://uptime.example.com/api/v1/heartbeat/not-a-real-one"
"""Address of a heartbeat, which leads nowhere."""


@pytest.mark.parametrize("value", [HEARTBEAT_URL, f"  {HEARTBEAT_URL}\n"])
def test_reads_the_address_of_the_heartbeat_without_showing_it(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("DEMO_RESET_HEARTBEAT_URL", value)

    settings = Settings(_env_file=None)

    assert settings.demo_reset_heartbeat_url is not None
    assert settings.demo_reset_heartbeat_url.get_secret_value() == HEARTBEAT_URL
    assert "not-a-real-one" not in repr(settings)


@pytest.mark.parametrize("value", ["", "   "])
def test_reads_a_blank_address_of_the_heartbeat_as_none(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("DEMO_RESET_HEARTBEAT_URL", value)

    assert Settings(_env_file=None).demo_reset_heartbeat_url is None


@pytest.mark.parametrize(
    "value",
    [HEARTBEAT_URL.replace("https", "http"), HEARTBEAT_URL.removeprefix("https://"), "ftp://x"],
)
def test_refuses_an_address_of_the_heartbeat_that_is_not_https(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("DEMO_RESET_HEARTBEAT_URL", value)

    with pytest.raises(ValidationError, match="demo_reset_heartbeat_url") as caught:
        Settings(_env_file=None)

    assert value not in str(caught.value)


def test_hides_the_secrets_when_another_setting_is_wrong(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("R2_ENDPOINT", "https://r2.example.com")
    monkeypatch.setenv("DEMO_RESET_HEARTBEAT_URL", HEARTBEAT_URL)

    with pytest.raises(ValidationError, match="together") as caught:
        Settings(_env_file=None)

    assert "not-a-real-one" not in str(caught.value)


@pytest.mark.parametrize("value", ["short", TOKEN_KEY[:-2], TOKEN_KEY + "AAAA", "é" * 44])
def test_refuses_a_key_of_the_tokens_that_fernet_cannot_use(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("TOKEN_ENCRYPTION_KEY", value)

    with pytest.raises(ValidationError, match="token_encryption_key"):
        Settings(_env_file=None)


@pytest.mark.parametrize(("value", "expected"), [("1", 1), ("200", 200), (" 1000 ", 1_000)])
def test_reads_the_sign_ups_per_hour(
    monkeypatch: pytest.MonkeyPatch, value: str, expected: int
) -> None:
    monkeypatch.setenv("SIGNUPS_PER_HOUR", value)

    assert Settings(_env_file=None).signups_per_hour == expected


@pytest.mark.parametrize("value", ["0", "-5", "1001", "beaucoup", "2.5"])
def test_refuses_sign_ups_per_hour_out_of_bounds(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    monkeypatch.setenv("SIGNUPS_PER_HOUR", value)

    with pytest.raises(ValidationError, match="signups_per_hour"):
        Settings(_env_file=None)


def set_r2(monkeypatch: pytest.MonkeyPatch, **changes: str) -> None:
    """Set the variables of R2, with some values changed."""
    for name, value in {**R2_VARIABLES, **changes}.items():
        monkeypatch.setenv(name, value)


def test_reads_the_settings_of_r2_without_showing_the_secret(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    set_r2(monkeypatch)

    settings = Settings(_env_file=None)

    assert settings.r2_endpoint == "https://account.r2.cloudflarestorage.com"
    assert settings.r2_bucket == "fanal-media"
    assert settings.r2_access_key_id == "test-key-id"
    assert settings.r2_secret_access_key is not None
    assert settings.r2_secret_access_key.get_secret_value() == "test-secret-key"
    assert settings.r2_public_url == "https://media.fanal.issoufi.fr"
    assert "test-secret-key" not in repr(settings)


def test_drops_the_trailing_slash_of_the_addresses_of_r2(monkeypatch: pytest.MonkeyPatch) -> None:
    set_r2(
        monkeypatch,
        R2_ENDPOINT=" https://account.r2.cloudflarestorage.com/ ",
        R2_PUBLIC_URL="https://media.fanal.issoufi.fr/",
    )

    settings = Settings(_env_file=None)

    assert settings.r2_endpoint == "https://account.r2.cloudflarestorage.com"
    assert settings.r2_public_url == "https://media.fanal.issoufi.fr"


@pytest.mark.parametrize("name", list(R2_VARIABLES))
@pytest.mark.parametrize("value", [None, "", "   "])
def test_refuses_a_part_of_the_settings_of_r2(
    monkeypatch: pytest.MonkeyPatch, name: str, value: str | None
) -> None:
    set_r2(monkeypatch)
    if value is None:
        monkeypatch.delenv(name)
    else:
        monkeypatch.setenv(name, value)

    with pytest.raises(ValidationError, match="together"):
        Settings(_env_file=None)


@pytest.mark.parametrize("name", ["R2_ENDPOINT", "R2_PUBLIC_URL"])
@pytest.mark.parametrize(
    "value", ["http://media.fanal.issoufi.fr", "media.fanal.issoufi.fr", "ftp://x"]
)
def test_refuses_an_address_of_r2_that_is_not_https(
    monkeypatch: pytest.MonkeyPatch, name: str, value: str
) -> None:
    set_r2(monkeypatch, **{name: value})

    with pytest.raises(ValidationError, match="https://"):
        Settings(_env_file=None)


@pytest.mark.parametrize("value", ["", "   "])
def test_reads_blank_settings_of_r2_as_none(monkeypatch: pytest.MonkeyPatch, value: str) -> None:
    for name in R2_VARIABLES:
        monkeypatch.setenv(name, value)

    settings = Settings(_env_file=None)

    assert settings.r2_endpoint is None
    assert settings.r2_public_url is None


GOOGLE_VARIABLES = {
    "GOOGLE_CLIENT_ID": "1234-fanal.apps.googleusercontent.com",
    "GOOGLE_CLIENT_SECRET": "client-secret-of-the-tests",
}
"""Variables of the OAuth client of Google, with values made up for the tests."""


def test_reads_the_client_of_google_without_showing_its_secret(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    for name, value in GOOGLE_VARIABLES.items():
        monkeypatch.setenv(name, value)

    settings = Settings(_env_file=None)

    assert settings.google_client_id == "1234-fanal.apps.googleusercontent.com"
    assert settings.google_client_secret is not None
    assert settings.google_client_secret.get_secret_value() == "client-secret-of-the-tests"
    assert "client-secret-of-the-tests" not in repr(settings)


def test_keeps_the_sign_in_with_google_off_by_default() -> None:
    settings = Settings(_env_file=None)

    assert settings.google_client_id is None
    assert settings.google_client_secret is None


@pytest.mark.parametrize("name", list(GOOGLE_VARIABLES))
@pytest.mark.parametrize("value", [None, "", "   "])
def test_refuses_the_client_of_google_without_its_secret_or_the_reverse(
    monkeypatch: pytest.MonkeyPatch, name: str, value: str | None
) -> None:
    for variable, variable_value in GOOGLE_VARIABLES.items():
        monkeypatch.setenv(variable, variable_value)
    if value is None:
        monkeypatch.delenv(name)
    else:
        monkeypatch.setenv(name, value)

    with pytest.raises(ValidationError, match="GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET"):
        Settings(_env_file=None)


@pytest.mark.parametrize("value", ["", "   "])
def test_reads_a_blank_client_of_google_as_none(
    monkeypatch: pytest.MonkeyPatch, value: str
) -> None:
    for name in GOOGLE_VARIABLES:
        monkeypatch.setenv(name, value)

    settings = Settings(_env_file=None)

    assert settings.google_client_id is None
    assert settings.google_client_secret is None
