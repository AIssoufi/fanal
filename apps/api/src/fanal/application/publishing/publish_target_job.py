"""Running a `publish_target` job of the queue: a post on one social account."""

import logging
from datetime import datetime

from fanal.application.jobs.failures import describe_error, settle_failure
from fanal.application.jobs.ports import JobOutcome, StoredJob
from fanal.application.jobs.services import DispatchServices
from fanal.application.publishing.failure_notice import notify_author
from fanal.application.publishing.jobs import read_target_key
from fanal.application.publishing.ports import (
    PublishError,
    PublishRequest,
    TargetToPublish,
)
from fanal.application.publishing.repeat_post import schedule_next_post
from fanal.domain.posts import PostStatus, TargetStatus, next_status, settled_action
from fanal.domain.social_accounts import (
    NETWORK_NAMES,
    AccountStatus,
    Network,
    current_status,
    sign,
)

logger = logging.getLogger(__name__)


def to_request(target: TargetToPublish) -> PublishRequest:
    """Return what the connector of the network receives for a target: the text of the post
    signed by the account."""
    return PublishRequest(
        idempotency_key=target.id,
        network=target.network,
        handle=target.handle,
        body=sign(text=target.body, signature=target.signature),
        thread=target.thread,
        media=target.media,
    )


def expired_connection_answer(network: Network) -> str:
    """Return the answer that a target gets when the connection of its account has ended, such
    as « La connexion à TikTok a expiré : reconnectez le compte dans Fanal pour publier. »."""
    name = NETWORK_NAMES[network]
    return f"La connexion à {name} a expiré\u00a0: reconnectez le compte dans Fanal pour publier."


def is_account_expired(*, target: TargetToPublish, now: datetime) -> bool:
    """Return whether the account of a target is expired now: saved so, or its token ended."""
    status = current_status(
        status=target.account_status, expires_at=target.account_expires_at, now=now
    )
    return status is AccountStatus.EXPIRED


def is_publishable(target: TargetToPublish) -> bool:
    """Return whether a target still has to go out: pending, on a post still scheduled. A
    published target is never sent again."""
    return target.status is TargetStatus.PENDING and target.post_status is PostStatus.SCHEDULED


async def settle_post(*, target: TargetToPublish, services: DispatchServices) -> None:
    """Publish or fail the post of a target once every target of the post is settled; then
    schedule the next post of a daily post once published, or tell the author of a failed one."""
    statuses = await services.publishing.list_target_statuses(target.post_id)
    action = settled_action(statuses)
    if action is None:
        return
    status = next_status(target.post_status, action)
    await services.publishing.save_post_status(
        post_id=target.post_id, status=status, now=services.clock.now()
    )
    if status is PostStatus.PUBLISHED:
        await schedule_next_post(post_id=target.post_id, services=services)
    if status is PostStatus.FAILED:
        await notify_author(post_id=target.post_id, services=services)


async def publish_target_job(*, job: StoredJob, services: DispatchServices) -> JobOutcome:
    """Publish the post of a `publish_target` job on its social account.

    A target already published, a post no longer scheduled or gone, are skipped. A try on an
    expired account, saved so or whose token has ended, fails without reaching the network, as
    the network would refuse it, until the account is reconnected. A try that fails is tried
    again after 1, 5, then 15 minutes, 5 times in all; the target keeps the answer of the
    network meanwhile, and fails with its post after the last try. The target counts each try,
    with the time of the first and of the last. Once every target is settled, the post is
    published, or failed when one target failed; a daily post once published is scheduled again
    for the next day, and the author of a failed one gets an e-mail.

    Returns:
        `DONE` once published, `SKIPPED` when nothing was left to do, `RETRIED` or `FAILED`
        when the network refused the post, and `FAILED` for a job whose payload is unreadable.
    """
    try:
        key = read_target_key(payload=job.payload, workspace_id=job.workspace_id)
    except ValueError as error:
        logger.error("The job %s names no target: %s", job.id, error)
        await services.jobs.mark_failed(job_id=job.id, error=describe_error(error))
        return JobOutcome.FAILED
    target = await services.publishing.find_target_for_update(key)
    if target is None or not is_publishable(target):
        await services.jobs.mark_done(job_id=job.id, payload=job.payload)
        return JobOutcome.SKIPPED
    tried_at = services.clock.now()
    try:
        if is_account_expired(target=target, now=tried_at):
            raise PublishError(expired_connection_answer(target.network))
        published = await services.publisher.publish(to_request(target))
    except Exception as error:
        if isinstance(error, PublishError):
            logger.warning("The network refused the target %s: %s", target.id, error)
        else:
            logger.exception("The target %s could not be published.", target.id)
        outcome = await settle_failure(
            job=job, error=error, jobs=services.jobs, now=services.clock.now()
        )
        is_final = outcome is JobOutcome.FAILED
        answer = error.answer_for(is_final=is_final) if isinstance(error, PublishError) else None
        await services.publishing.save_failure(
            target_id=target.id, answer=answer, is_final=is_final, tried_at=tried_at
        )
        if is_final:
            await settle_post(target=target, services=services)
        return outcome
    await services.publishing.save_published(
        target_id=target.id,
        external_id=published.external_id,
        published_at=services.clock.now(),
        tried_at=tried_at,
    )
    await services.jobs.mark_done(job_id=job.id, payload=job.payload)
    await settle_post(target=target, services=services)
    return JobOutcome.DONE
