"""Routes that Cloud Scheduler calls each minute, hidden from the OpenAPI document, which
describes the API of the web app."""

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from fanal.api.internal.dependencies import Services, require_internal_caller
from fanal.application.jobs.dispatch import dispatch_due_jobs

router = APIRouter(
    prefix="/internal",
    include_in_schema=False,
    dependencies=[Depends(require_internal_caller)],
)


class DispatchAnswer(BaseModel):
    """What a run of the dispatcher did, job by job."""

    done: int = Field(description="Jobs that ran to their end.")
    skipped: int = Field(description="Jobs that had nothing left to do.")
    retried: int = Field(description="Jobs that failed and wait for their next try.")
    failed: int = Field(description="Jobs that failed for good.")


@router.post("/dispatch")
async def dispatch(services: Services) -> DispatchAnswer:
    """Run the jobs that are due, 20 at most, and report what they did.

    Cloud Scheduler calls it each minute. A job that failed for good still answers 200: the run
    itself went well, and calling again would not help.
    """
    report = await dispatch_due_jobs(services=services)
    return DispatchAnswer(
        done=report.done, skipped=report.skipped, retried=report.retried, failed=report.failed
    )
