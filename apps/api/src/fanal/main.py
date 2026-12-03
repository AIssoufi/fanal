"""Entry point of the API: builds the FastAPI application served by Uvicorn."""

from importlib.metadata import version

from fastapi import FastAPI

from fanal.api.health import router as health_router

DISTRIBUTION_NAME = "fanal-api"
"""Name of the Python distribution, used to read the version from its metadata."""


def create_app() -> FastAPI:
    """Build the FastAPI application with its metadata and routers."""
    app = FastAPI(
        title="Fanal API",
        summary="Schedule and publish posts on social networks.",
        description=(
            "REST API of Fanal, a social media post scheduler built as a technical demo. "
            "Errors follow the problem details format (RFC 9457)."
        ),
        version=version(DISTRIBUTION_NAME),
    )
    app.include_router(health_router)
    return app


app = create_app()
