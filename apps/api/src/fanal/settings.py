"""Settings of the API, read from the environment and from the `.env` file of `apps/api`.

Each field reads the environment variable of the same name in capitals, such as `SENTRY_DSN`.
`.env.example` lists them with local values.
"""

from pathlib import Path
from typing import Annotated, Self

from cryptography.fernet import Fernet
from pydantic import Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

from fanal.domain.attempts import DEFAULT_SIGNUPS_PER_HOUR

DEFAULT_ENVIRONMENT = "development"
"""Environment of the API when `SENTRY_ENVIRONMENT` is not set: a developer's machine."""

ORIGIN_SEPARATOR = ","
"""Separator of the origins in `CORS_ORIGINS`."""

JWT_SECRET_MIN_LENGTH = 32
"""Fewest characters of `JWT_SECRET`: 32 bytes, as long as the SHA-256 that signs the tokens."""

LOCAL_WEB_APP_URL = "http://localhost:5173"
"""Address of the web app on a developer's machine, served by `pnpm dev`."""

DEFAULT_MEDIA_FOLDER = Path("uploads")
"""Folder of the media files on a developer's machine, in the folder the API starts in."""

INTERNAL_SECRET_MIN_LENGTH = 32
"""Fewest characters of `INTERNAL_SECRET`, as many as `JWT_SECRET`."""

MAX_SIGNUPS_PER_HOUR = 1_000
"""Most sign-ups per hour and IP address that the settings accept, for the user journeys."""

SIMULATOR_MAX_LATENCY_MS = 60_000
"""Longest wait of the Simulator, a minute: past it, a run of the dispatcher would last too long."""


class Settings(BaseSettings):
    """Settings of the API. A missing variable takes its default: the API starts without any."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    database_url: str | None = Field(
        default=None,
        description=(
            "Postgres of the API, as an SQLAlchemy URL with the psycopg driver, such as "
            "`postgresql+psycopg://user:password@host:5432/fanal`. Needed by the migrations."
        ),
    )
    sentry_dsn: str | None = Field(
        default=None,
        description="DSN of the Sentry project of the API. Without it, no error is sent.",
    )
    sentry_environment: str = Field(
        default=DEFAULT_ENVIRONMENT,
        description="Environment that Sentry files the errors under, such as `production`.",
    )
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=list,
        description=(
            "Origins of the web app allowed to call the API from a browser, separated by commas, "
            "such as `http://localhost:5173`. None by default."
        ),
    )
    jwt_secret: SecretStr | None = Field(
        default=None,
        min_length=JWT_SECRET_MIN_LENGTH,
        description=(
            "Key that signs the access tokens, of 32 characters or more, such as the output of "
            "`openssl rand -hex 32`. Without it, the API draws one at each start: the access "
            "tokens then end with the process, which only suits a developer's machine."
        ),
    )

    token_encryption_key: SecretStr | None = Field(
        default=None,
        description=(
            "Key that encrypts the tokens of the social networks in the database: 32 random "
            "bytes in base64url, such as the output of `uv run fanal token-key`. Without it, the "
            "API draws one at each start: the tokens kept before can then no longer be read, "
            "which only suits a developer's machine."
        ),
    )

    web_app_url: str = Field(
        default=LOCAL_WEB_APP_URL,
        min_length=1,
        description=(
            "Address of the web app, where the links of the e-mails lead, such as "
            "`https://fanal.issoufi.fr`. The web app of a developer's machine by default."
        ),
    )

    media_folder: Path = Field(
        default=DEFAULT_MEDIA_FOLDER,
        description=(
            "Folder where the API keeps the files of the media on a developer's machine, in "
            "place of R2, such as `uploads`: relative to the folder the API starts in, created "
            "at the first upload."
        ),
    )

    signups_per_hour: int = Field(
        default=DEFAULT_SIGNUPS_PER_HOUR,
        ge=1,
        le=MAX_SIGNUPS_PER_HOUR,
        description=(
            "Sign-ups that an IP address may make in an hour, an accepted invitation included: "
            "5 by default, as in production. Only the server of the user journeys raises it, "
            "since their sign-ups all come from one IP address."
        ),
    )

    simulator_latency_ms: int = Field(
        default=0,
        ge=0,
        le=SIMULATOR_MAX_LATENCY_MS,
        description=(
            "Time that the Simulator takes to publish each target, in milliseconds, as a network "
            "would: none by default."
        ),
    )

    simulator_failure_rate: float = Field(
        default=0.0,
        ge=0.0,
        le=1.0,
        description=(
            "Share of the tries that the Simulator refuses, from 0 (none, the default) to 1 "
            "(all), to see the new tries and the failures."
        ),
    )

    internal_secret: SecretStr | None = Field(
        default=None,
        min_length=INTERNAL_SECRET_MIN_LENGTH,
        description=(
            "Shared secret that lets a developer call the `/internal` routes, such as "
            "`POST /internal/dispatch`, in `Authorization: Bearer`: 32 characters or more, such "
            "as the output of `openssl rand -hex 32`. Unset in production, where only Cloud "
            "Scheduler calls them."
        ),
    )

    scheduler_audience: str | None = Field(
        default=None,
        description=(
            "Audience of the OpenID Connect tokens of Cloud Scheduler, which its jobs give, such "
            "as `https://api.fanal.issoufi.fr`. Set with `SCHEDULER_SERVICE_ACCOUNT`."
        ),
    )

    scheduler_service_account: str | None = Field(
        default=None,
        description=(
            "E-mail of the service account that Cloud Scheduler calls the `/internal` routes "
            "as, such as `fanal-scheduler@fanal-demo.iam.gserviceaccount.com`. Set with "
            "`SCHEDULER_AUDIENCE`."
        ),
    )

    cloud_tasks_queue: str | None = Field(
        default=None,
        description=(
            "Queue of Cloud Tasks that wakes the dispatcher at the time of each job, such as "
            "`projects/fanal-demo/locations/europe-west1/queues/fanal-dispatch`. Its tasks call "
            "`DISPATCH_URL` as `SCHEDULER_SERVICE_ACCOUNT`, for `SCHEDULER_AUDIENCE`, so both "
            "must be set. Unset on a developer's machine: nothing wakes the dispatcher."
        ),
    )

    dispatch_url: str | None = Field(
        default=None,
        description=(
            "Address of `POST /internal/dispatch` that the tasks of Cloud Tasks call, such as "
            "that of the Cloud Run service. Unset: `<SCHEDULER_AUDIENCE>/internal/dispatch`."
        ),
    )

    resend_api_key: SecretStr | None = Field(
        default=None,
        description=(
            "Key of the Resend API, which delivers the e-mails, from the secret of the same name "
            "in Secret Manager. Without it, as on a developer's machine, the e-mails are written "
            "in the logs instead, links included, which never suits production."
        ),
    )

    @field_validator(
        "database_url",
        "sentry_dsn",
        "jwt_secret",
        "token_encryption_key",
        "internal_secret",
        "scheduler_audience",
        "scheduler_service_account",
        "resend_api_key",
        "cloud_tasks_queue",
        "dispatch_url",
        mode="before",
    )
    @classmethod
    def drop_blank_values(cls, value: object) -> object:
        """Read a blank value, such as `SENTRY_DSN=` in `.env`, as none."""
        if isinstance(value, str) and not value.strip():
            return None
        return value

    @field_validator("token_encryption_key")
    @classmethod
    def check_token_key(cls, value: SecretStr | None) -> SecretStr | None:
        """Refuse a key that Fernet cannot use, at start rather than at the first connection.

        Raises:
            ValueError: When the key is not 32 bytes in base64url.
        """
        if value is not None:
            Fernet(value.get_secret_value().encode("ascii"))
        return value

    @field_validator("cors_origins", mode="before")
    @classmethod
    def split_origins(cls, value: object) -> object:
        """Split `CORS_ORIGINS` on commas, dropping the blanks and a trailing slash of each."""
        if not isinstance(value, str):
            return value
        origins = (origin.strip().rstrip("/") for origin in value.split(ORIGIN_SEPARATOR))
        return [origin for origin in origins if origin]

    @field_validator("web_app_url", mode="before")
    @classmethod
    def drop_trailing_slash(cls, value: object) -> object:
        """Drop the blanks and a trailing slash, which the paths of the links would double. A
        blank address then breaks the minimum length."""
        if not isinstance(value, str):
            return value
        return value.strip().rstrip("/")

    @model_validator(mode="after")
    def check_scheduler(self) -> Self:
        """Refuse an audience without its service account, or the reverse: any Google account
        can get a token for any audience, so the account alone tells Cloud Scheduler apart. A
        queue of Cloud Tasks needs both, since its tasks call as that account.

        Raises:
            ValueError: When only one of the two is set, or a queue without them.
        """
        has_audience = self.scheduler_audience is not None
        has_account = self.scheduler_service_account is not None
        if has_audience != has_account:
            raise ValueError("Set SCHEDULER_AUDIENCE and SCHEDULER_SERVICE_ACCOUNT together.")
        has_queue = self.cloud_tasks_queue is not None
        if has_queue and not has_audience:
            raise ValueError(
                "Set SCHEDULER_AUDIENCE and SCHEDULER_SERVICE_ACCOUNT with CLOUD_TASKS_QUEUE."
            )
        return self
