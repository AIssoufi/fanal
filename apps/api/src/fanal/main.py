"""Entry point of the API: builds the FastAPI application served by Uvicorn."""

import logging
import secrets
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from importlib.metadata import version
from typing import Any

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from fanal.adapters.clock import SystemClock
from fanal.adapters.database.engine import create_database_engine, create_session_factory
from fanal.adapters.error_tracking import start_error_tracking
from fanal.adapters.security.access_tokens import JwtAccessTokens
from fanal.adapters.security.passwords import Argon2PasswordHasher
from fanal.adapters.security.token_cipher import FernetTokenCipher, draw_token_key
from fanal.adapters.storage.local import LocalMediaFiles
from fanal.api.accounts.errors import install_account_error_handler
from fanal.api.accounts.router import router as accounts_router
from fanal.api.auth.errors import RETRY_AFTER_HEADER, install_auth_error_handler
from fanal.api.auth.google import router as google_sign_in_router
from fanal.api.auth.router import router as auth_router
from fanal.api.dependencies import AppResources
from fanal.api.health import router as health_router
from fanal.api.internal.router import router as internal_router
from fanal.api.media.errors import install_media_error_handler
from fanal.api.media.files import router as media_files_router
from fanal.api.media.router import router as media_router
from fanal.api.posts.calendar import router as calendar_router
from fanal.api.posts.errors import install_post_error_handler
from fanal.api.posts.hashtags import router as hashtags_router
from fanal.api.posts.mentions import router as mentions_router
from fanal.api.posts.router import router as posts_router
from fanal.api.problems import install_problem_handlers, use_problem_media_type
from fanal.api.profile.deletion import router as deletion_router
from fanal.api.profile.router import router as profile_router
from fanal.api.simulator.router import router as simulator_router
from fanal.api.stats.router import router as stats_router
from fanal.api.team.errors import install_team_error_handler
from fanal.api.team.router import access_requests_router, invitations_router, members_router
from fanal.composition import (
    demo_heartbeat_of,
    dispatch_alarm_of,
    email_sender_of,
    google_accounts_of,
    internal_callers_of,
    media_storage_of,
    simulator_of,
)
from fanal.domain.attempts import attempt_limits
from fanal.settings import JWT_SECRET_MIN_LENGTH, Settings

DISTRIBUTION_NAME = "fanal-api"
"""Name of the Python distribution, used to read the version from its metadata."""

logger = logging.getLogger(__name__)


def read_jwt_secret(settings: Settings) -> str:
    """Return the signing key of the access tokens, drawn at random when `JWT_SECRET` is unset.

    A drawn key changes at each start, which closes no session: the web app renews its access
    token with its refresh token, kept in the database.
    """
    if settings.jwt_secret is not None:
        return settings.jwt_secret.get_secret_value()
    logger.warning("JWT_SECRET is not set: the access tokens last until the API stops.")
    return secrets.token_hex(JWT_SECRET_MIN_LENGTH)


def read_token_key(settings: Settings) -> str:
    """Return the key that encrypts the tokens of the networks, drawn at random when
    `TOKEN_ENCRYPTION_KEY` is unset.

    A drawn key changes at each start: the tokens kept before can no longer be read, and their
    accounts need to be reconnected.
    """
    if settings.token_encryption_key is not None:
        return settings.token_encryption_key.get_secret_value()
    logger.warning(
        "TOKEN_ENCRYPTION_KEY is not set: the tokens of the networks last until the API stops."
    )
    return draw_token_key()


def create_app(settings: Settings | None = None) -> FastAPI:
    """Build the FastAPI application with its metadata, middlewares and routers.

    Args:
        settings: Settings of the API; read from the environment and `.env` when left out.
    """
    settings = settings or Settings()
    api_version = version(DISTRIBUTION_NAME)
    start_error_tracking(
        dsn=settings.sentry_dsn,
        environment=settings.sentry_environment,
        version=api_version,
    )
    engine = create_database_engine(settings.database_url) if settings.database_url else None

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        """Close the connections to the database when the API stops."""
        yield
        if engine is not None:
            await engine.dispose()

    app = FastAPI(
        title="Fanal API",
        summary="Schedule and publish posts on social networks.",
        description=(
            "REST API of Fanal, a social media post scheduler built as a technical demo. "
            "Errors follow the problem details format (RFC 9457)."
        ),
        version=api_version,
        lifespan=lifespan,
    )
    secret = read_jwt_secret(settings)
    simulator = simulator_of(settings)
    clock = SystemClock()
    app.state.resources = AppResources(
        database_sessions=create_session_factory(engine) if engine is not None else None,
        passwords=Argon2PasswordHasher(),
        access_tokens=JwtAccessTokens(secret=secret),
        clock=clock,
        media_files=LocalMediaFiles(folder=settings.media_folder, secret=secret),
        internal_callers=internal_callers_of(settings),
        publisher=simulator,
        stats_source=simulator,
        email_sender=email_sender_of(settings),
        web_app_url=settings.web_app_url,
        token_cipher=FernetTokenCipher(read_token_key(settings)),
        oauth_secret=secret,
        attempt_limits=attempt_limits(signups_per_hour=settings.signups_per_hour),
        dispatch_alarm=dispatch_alarm_of(settings=settings, clock=clock),
        demo_heartbeat=demo_heartbeat_of(settings),
        media_storage=media_storage_of(settings),
        google_accounts=google_accounts_of(settings),
    )
    # The web app calls the API from another origin: only the listed origins may read its answers.
    # It reads `Retry-After` to tell how long to wait after a 429, a header browsers hide unless
    # it is exposed.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=[RETRY_AFTER_HEADER],
    )
    install_problem_handlers(app)
    install_auth_error_handler(app)
    install_post_error_handler(app)
    install_media_error_handler(app)
    install_team_error_handler(app)
    install_account_error_handler(app)
    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(google_sign_in_router)
    app.include_router(profile_router)
    app.include_router(deletion_router)
    app.include_router(posts_router)
    app.include_router(hashtags_router)
    app.include_router(mentions_router)
    app.include_router(stats_router)
    app.include_router(calendar_router)
    app.include_router(accounts_router)
    app.include_router(simulator_router)
    app.include_router(media_router)
    app.include_router(media_files_router)
    app.include_router(members_router)
    app.include_router(invitations_router)
    app.include_router(access_requests_router)
    app.include_router(internal_router)
    document_problems(app)
    return app


def document_problems(app: FastAPI) -> None:
    """Make the OpenAPI document give the media type of the problems to the error responses."""
    build_document = app.openapi

    def openapi() -> dict[str, Any]:
        return use_problem_media_type(build_document())

    app.openapi = openapi  # type: ignore[method-assign]


app = create_app()
