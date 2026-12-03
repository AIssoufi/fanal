"""Health check route, used by the hosting platform and the uptime checks."""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel, ConfigDict, Field

router = APIRouter(tags=["health"])


class HealthResponse(BaseModel):
    """Body returned by the health check."""

    model_config = ConfigDict(json_schema_extra={"examples": [{"status": "ok"}]})

    status: Literal["ok"] = Field(description="Always `ok` when the API answers.")


@router.get(
    "/health",
    summary="Check that the API is running",
    description=(
        "Returns `ok` as soon as the API process accepts requests. "
        "It does not check the database or any other dependency."
    ),
    response_description="The API is running.",
)
async def get_health() -> HealthResponse:
    """Report that the API process is up."""
    return HealthResponse(status="ok")
