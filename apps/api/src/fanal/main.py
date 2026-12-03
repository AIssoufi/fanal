"""Entry point of the API: builds the FastAPI application served by Uvicorn."""

from importlib.metadata import version

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from fanal.adapters.error_tracking import start_error_tracking
from fanal.api.health import router as health_router
from fanal.settings import Settings

DISTRIBUTION_NAME = "fanal-api"
"""Name of the Python distribution, used to read the version from its metadata."""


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
    app = FastAPI(
        title="Fanal API",
        summary="Schedule and publish posts on social networks.",
        description=(
            "REST API of Fanal, a social media post scheduler built as a technical demo. "
            "Errors follow the problem details format (RFC 9457)."
        ),
        version=api_version,
    )
    # The web app calls the API from another origin: only the listed origins may read its answers.
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.include_router(health_router)
    return app


app = create_app()
