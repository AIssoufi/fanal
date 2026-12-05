"""Collecting the figures of one day for every published post, once a day."""

import logging
from dataclasses import dataclass
from datetime import date

from fanal.application.stats.ports import DailyStats, StatsError, StatsRequest, StatsServices
from fanal.domain.stats import collection_window, previous_day

logger = logging.getLogger(__name__)


@dataclass(frozen=True)
class CollectReport:
    """What a collection did."""

    day: date
    collected: int
    """Targets whose figures of the day are kept."""
    failed: int
    """Targets whose network did not give them: the next run asks again."""


async def collect_daily_stats(*, services: StatsServices, day: date | None = None) -> CollectReport:
    """Ask the network of each target published during the 90 days up to `day`
    for its figures of that day, then keep them in one transaction, replacing those of an
    earlier run.

    Args:
        services: Dependencies of the collection.
        day: Day to collect; by default the day before the current time, the last full day, in
            UTC.
    """
    collected_day = day if day is not None else previous_day(services.clock.now())
    window = collection_window(collected_day)
    targets = await services.stats.list_published_targets(since=window.since, until=window.until)
    rows: list[DailyStats] = []
    failed = 0
    for target in targets:
        request = StatsRequest(
            external_id=target.external_id,
            network=target.network,
            published_at=target.published_at,
            day=collected_day,
        )
        try:
            figures = await services.source.fetch_stats(request)
        except StatsError:
            logger.warning("The figures of the target %s are missing.", target.id)
            failed += 1
            continue
        rows.append(
            DailyStats(
                target_id=target.id,
                workspace_id=target.workspace_id,
                day=collected_day,
                figures=figures,
            )
        )
    await services.stats.save_daily_stats(rows)
    await services.unit_of_work.commit()
    return CollectReport(day=collected_day, collected=len(rows), failed=failed)
