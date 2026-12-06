"""Routes that Cloud Scheduler calls, every 15 minutes, each morning or each night, hidden from
the OpenAPI document, which describes the API of the web app."""

from datetime import date

from fastapi import APIRouter, Depends
from pydantic import BaseModel, Field

from fanal.api.internal.dependencies import (
    DemoDependencies,
    Services,
    StatsDependencies,
    require_internal_caller,
)
from fanal.application.demo.reset_demo import reset_demo
from fanal.application.jobs.dispatch import dispatch_due_jobs
from fanal.application.stats.collect_stats import collect_daily_stats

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

    Cloud Scheduler calls it every 15 minutes (ADR 0009). A job that failed for good still answers
    200: the run itself went well, and calling again would not help.
    """
    report = await dispatch_due_jobs(services=services)
    return DispatchAnswer(
        done=report.done, skipped=report.skipped, retried=report.retried, failed=report.failed
    )


class CollectStatsAnswer(BaseModel):
    """What a collection of the daily figures did."""

    day: date = Field(description="Day whose figures were collected.")
    collected: int = Field(description="Published posts whose figures of the day are kept.")
    failed: int = Field(description="Published posts whose network did not give them.")


@router.post("/collect-stats")
async def collect_stats(services: StatsDependencies, day: date | None = None) -> CollectStatsAnswer:
    """Collect the figures of one day, the day before by default, for each post published in the
    90 days up to it, and report what it did.

    Cloud Scheduler calls it each morning. Calling it again for the same day replaces the
    figures, and a post whose network did not give them still answers 200: the next run asks
    again.
    """
    report = await collect_daily_stats(services=services, day=day)
    return CollectStatsAnswer(day=report.day, collected=report.collected, failed=report.failed)


class DemoResetAnswer(BaseModel):
    """What the new demo workspace holds."""

    members: int = Field(description="Members of the demo workspace.")
    accounts: int = Field(description="Social accounts of the demo workspace.")
    posts: int = Field(description="Posts of the demo workspace.")


@router.post("/demo-reset")
async def demo_reset(services: DemoDependencies) -> DemoResetAnswer:
    """Replace the demo workspace, Maison Lumen, with a new one dated from now, and report it.

    Cloud Scheduler calls it each night. What visitors changed goes away, and the posts of the
    demo move to the current days, as `fanal seed` writes them.
    """
    summary = await reset_demo(services=services)
    return DemoResetAnswer(members=summary.members, accounts=summary.accounts, posts=summary.posts)
