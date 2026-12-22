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

HTTPS_PREFIX = "https://"
"""Start of the addresses of R2, which only answers in HTTPS."""

SIMULATOR_MAX_LATENCY_MS = 60_000
"""Longest wait of the Simulator, a minute: past it, a run of the dispatcher would last too long."""


class Settings(BaseSettings):
    """Settings of the API. A missing variable takes its default: the API starts without any."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        # An error of the settings ends in the logs: it names the setting, never its value, which
        # may be a secret.
        hide_input_in_errors=True,
    )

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

    r2_endpoint: str | None = Field(
        default=None,
        description=(
            "Address of the S3 API of the Cloudflare account that holds the bucket of the "
            "media, such as `https://<account id>.r2.cloudflarestorage.com`. With the four "
            "other `R2_` settings, the media files go to R2; without them, to `MEDIA_FOLDER`."
        ),
    )

    r2_bucket: str | None = Field(
        default=None,
        description="Bucket of R2 that holds the media files, such as `fanal-media`.",
    )

    r2_access_key_id: str | None = Field(
        default=None,
        description=(
            "Access key id of the API token of R2 that writes in the bucket. It is written in "
            "each upload address, so it is no secret."
        ),
    )

    r2_secret_access_key: SecretStr | None = Field(
        default=None,
        description="Secret access key of the API token of R2, which signs the upload addresses.",
    )

    r2_public_url: str | None = Field(
        default=None,
        description=(
            "Public address of the bucket, where anyone reads the media files, such as "
            "`https://media.fanal.issoufi.fr`."
        ),
    )

    google_client_id: str | None = Field(
        default=None,
        description=(
            "Id of the OAuth client of the Google Cloud project, of the type Web application, "
            "such as `1234-abcd.apps.googleusercontent.com`. With `GOOGLE_CLIENT_SECRET`, "
            '"Continuer avec Google" signs users in; without them, it tells that it is off.'
        ),
    )

    google_client_secret: SecretStr | None = Field(
        default=None,
        description="Secret of the OAuth client of Google, sent with each code.",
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

    demo_reset_heartbeat_url: SecretStr | None = Field(
        default=None,
        description=(
            "Secret address of the heartbeat of Better Stack that the API requests after each "
            "reset of the demo. Without it, as on a developer's machine, nothing is signalled."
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
        "demo_reset_heartbeat_url",
        "cloud_tasks_queue",
        "dispatch_url",
        "r2_endpoint",
        "r2_bucket",
        "r2_access_key_id",
        "r2_secret_access_key",
        "r2_public_url",
        "google_client_id",
        "google_client_secret",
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

    @field_validator("r2_endpoint", "r2_public_url")
    @classmethod
    def check_https(cls, value: str | None) -> str | None:
        """Refuse an address of R2 that is not HTTPS, and drop its trailing slash.

        Raises:
            ValueError: When the address does not start with `https://`.
        """
        if value is None:
            return None
        address = value.strip().rstrip("/")
        if not address.startswith(HTTPS_PREFIX):
            raise ValueError(f"The address must start with {HTTPS_PREFIX}.")
        return address

    @field_validator("demo_reset_heartbeat_url")
    @classmethod
    def check_heartbeat(cls, value: SecretStr | None) -> SecretStr | None:
        """Refuse an address of the heartbeat that is not HTTPS, and drop the blanks around it.

        Raises:
            ValueError: When the address does not start with `https://`.
        """
        if value is None:
            return None
        address = value.get_secret_value().strip()
        if not address.startswith(HTTPS_PREFIX):
            raise ValueError(f"The address of the heartbeat must start with {HTTPS_PREFIX}.")
        return SecretStr(address)

    @model_validator(mode="after")
    def check_r2(self) -> Self:
        """Refuse a part of the settings of R2 without the others, which would keep the media
        on the disk of Cloud Run, which forgets them at each start.

        Raises:
            ValueError: When some `R2_` settings are set, but not all five.
        """
        values = (
            self.r2_endpoint,
            self.r2_bucket,
            self.r2_access_key_id,
            self.r2_secret_access_key,
            self.r2_public_url,
        )
        set_count = sum(value is not None for value in values)
        is_partly_set = 0 < set_count < len(values)
        if is_partly_set:
            raise ValueError(
                "Set R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY and "
                "R2_PUBLIC_URL together."
            )
        return self

    @model_validator(mode="after")
    def check_google(self) -> Self:
        """Refuse the id of the OAuth client of Google without its secret, or the reverse.

        Raises:
            ValueError: When only one of the two is set.
        """
        has_id = self.google_client_id is not None
        has_secret = self.google_client_secret is not None
        if has_id != has_secret:
            raise ValueError("Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET together.")
        return self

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
