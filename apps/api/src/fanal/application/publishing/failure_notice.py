"""Telling the author of a post that it failed, by e-mail."""

import logging
import uuid

from fanal.application.emails.messages import SEND_EMAIL_JOB, name_post, publish_failed_payload
from fanal.application.jobs.services import DispatchServices

logger = logging.getLogger(__name__)


async def notify_author(*, post_id: uuid.UUID, services: DispatchServices) -> None:
    """Queue the e-mail that tells the author of a post just failed which networks refused it,
    with the link to its page.

    It runs in the transaction that fails the post, which happens once: the author gets one
    e-mail per failure. An author who deleted their account gets none.
    """
    notice = await services.publishing.find_failure_notice(post_id)
    if notice is None:
        logger.info("The failed post %s has no author left to tell.", post_id)
        return
    await services.jobs.enqueue(
        kind=SEND_EMAIL_JOB,
        payload=publish_failed_payload(
            to=notice.email,
            recipient_id=notice.author_id,
            name=notice.name,
            workspace=notice.workspace_name,
            post_id=post_id,
            post_name=name_post(title=notice.title, body=notice.body),
            networks=notice.networks,
        ),
        run_at=services.clock.now(),
        workspace_id=notice.workspace_id,
    )
