"""Repeating a daily post: once published, it is scheduled again for the next day."""

import logging
import uuid

from fanal.application.jobs.services import DispatchServices
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.posts import next_daily_date
from fanal.domain.users import zone_of

logger = logging.getLogger(__name__)


async def schedule_next_post(*, post_id: uuid.UUID, services: DispatchServices) -> None:
    """Schedule the next post of a post just published, when it repeats each day.

    The next post copies it, on the first day still to come, at the same time of the day in the
    time zone of its author, or in the one they had when they deleted their account. It queues one
    `publish_target` job per account, due then. It runs in the transaction that publishes the
    post, which happens once: a post is never repeated twice. A post that does not repeat is left
    as it is.
    """
    repetition = await services.publishing.find_repetition(post_id)
    if repetition is None:
        return
    now = services.clock.now()
    scheduled_at = next_daily_date(
        scheduled_at=repetition.scheduled_at, now=now, time_zone=zone_of(repetition.time_zone)
    )
    next_post = await services.publishing.save_repetition(
        post_id=post_id,
        scheduled_at=scheduled_at,
        time_zone=repetition.time_zone,
        now=now,
    )
    for account_id in next_post.account_ids:
        await services.jobs.enqueue(
            kind=PUBLISH_TARGET_JOB,
            payload=publish_target_payload(post_id=next_post.id, account_id=account_id),
            run_at=scheduled_at,
            workspace_id=next_post.workspace_id,
        )
    logger.info("The daily post %s comes back on %s as %s.", post_id, scheduled_at, next_post.id)
