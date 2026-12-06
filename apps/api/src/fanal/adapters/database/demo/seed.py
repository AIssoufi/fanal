"""Write the demo workspace to the database, replacing the previous one.

The rows have fixed ids, derived from the keys of the catalog, so that a link to a demo post still
works after a reset. Each target of a scheduled post gets its `publish_target` job, due at the date
of the post, as scheduling it through the API does: the dispatcher sends it then. Each published
target gets the figures of the Simulator for each day from its publication to the day before the
seed, as the daily collection would have kept them. The seed deletes
the demo workspace, whose rows go with it, and the demo users, then writes them again. It runs
inside the transaction of the caller: the database holds either the old demo or the new one, never a
mix.
"""

import uuid
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime

from sqlalchemy import delete, or_
from sqlalchemy.orm import Session

from fanal.adapters.database.demo.catalog import ACCOUNTS, MEMBERS, REVIEWER, WORKSPACE_NAME
from fanal.adapters.database.demo.planning import PlannedPost, plan_posts, require_time_zone
from fanal.adapters.database.due_times import note_due_time
from fanal.adapters.database.models import (
    Job,
    Membership,
    Post,
    PostTarget,
    Review,
    SocialAccount,
    StatsDaily,
    Submission,
    ThreadItem,
    User,
    Workspace,
)
from fanal.adapters.publishers.simulator_stats import simulated_figures
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.posts import PostStatus, ReviewDecision, TargetStatus
from fanal.domain.social_accounts import Network, saved_settings
from fanal.domain.stats import ONE_DAY, age_in_days, previous_day

DEMO_NAMESPACE = uuid.UUID("59b6c77a-b305-4337-869d-e2715b888ae1")
"""Namespace of the ids of the demo rows, which derive from it (UUID version 5)."""

EXTERNAL_ID_PREFIX = "demo-"
"""Start of the fake id that a network gave each published target of the demo."""


def demo_id(*parts: str) -> uuid.UUID:
    """Return the fixed id of a demo row, such as `demo_id("post", "new-pendants")`."""
    return uuid.uuid5(DEMO_NAMESPACE, "/".join(parts))


DEMO_WORKSPACE_ID = demo_id("workspace")
"""Id of the Maison Lumen workspace of the demo."""


@dataclass(frozen=True, slots=True)
class SeedSummary:
    """What the seed wrote."""

    workspace_id: uuid.UUID
    members: int
    accounts: int
    posts: int


def remove_demo(session: Session) -> None:
    """Delete the demo workspace, with every row of it, and the demo users, found by id or by
    e-mail address: the demo owns its addresses.

    Then detach every object of the session: Postgres deletes the rows of the workspace by
    cascade, behind the back of the session, which would take a new row with the id of a
    deleted one for a duplicate.
    """
    session.execute(delete(Workspace).where(Workspace.id == DEMO_WORKSPACE_ID))
    user_ids = [demo_id("user", member.key) for member in MEMBERS]
    emails = [member.email for member in MEMBERS]
    session.execute(delete(User).where(or_(User.id.in_(user_ids), User.email.in_(emails))))
    session.expunge_all()


def post_rows(
    *,
    planned: PlannedPost,
    users: Mapping[str, User],
    accounts: Mapping[Network, SocialAccount],
) -> tuple[Post, list[ThreadItem | PostTarget | Submission | Review]]:
    """Return the row of a planned post, then the rows that refer to it: the next messages of
    its thread, its targets, its submission and its approval."""
    post = Post(
        id=demo_id("post", planned.key),
        workspace_id=DEMO_WORKSPACE_ID,
        author_id=users[planned.author].id,
        title=planned.title,
        body=planned.body,
        status=planned.status,
        scheduled_at=planned.scheduled_at,
        created_at=planned.created_at,
        updated_at=planned.updated_at,
    )
    children: list[ThreadItem | PostTarget | Submission | Review] = [
        ThreadItem(
            id=demo_id("thread", planned.key, str(position)),
            workspace_id=DEMO_WORKSPACE_ID,
            post_id=post.id,
            position=position,
            body=body,
        )
        for position, body in enumerate(planned.thread, start=1)
    ]
    for target in planned.targets:
        target_id = demo_id("target", planned.key, target.network.value)
        is_published = target.status is TargetStatus.PUBLISHED
        children.append(
            PostTarget(
                id=target_id,
                workspace_id=DEMO_WORKSPACE_ID,
                post_id=post.id,
                social_account_id=accounts[target.network].id,
                status=target.status,
                external_id=f"{EXTERNAL_ID_PREFIX}{target_id.hex}" if is_published else None,
                published_at=target.published_at,
                last_error=target.last_error,
                created_at=planned.created_at,
                updated_at=planned.updated_at,
            )
        )
    if planned.submitted_at is not None:
        children.append(
            Submission(
                id=demo_id("submission", planned.key),
                workspace_id=DEMO_WORKSPACE_ID,
                post_id=post.id,
                submitter_id=users[planned.author].id,
                created_at=planned.submitted_at,
            )
        )
    if planned.approved_at is not None:
        children.append(
            Review(
                id=demo_id("review", planned.key),
                workspace_id=DEMO_WORKSPACE_ID,
                post_id=post.id,
                reviewer_id=users[REVIEWER].id,
                decision=ReviewDecision.APPROVED,
                created_at=planned.approved_at,
            )
        )
    return post, children


def job_rows(*, planned: PlannedPost, accounts: Mapping[Network, SocialAccount]) -> list[Job]:
    """Return the `publish_target` jobs of a planned post: one per pending target of a scheduled
    post, due at its date, none for any other post."""
    is_scheduled = planned.status is PostStatus.SCHEDULED and planned.scheduled_at is not None
    if not is_scheduled:
        return []
    post_id = demo_id("post", planned.key)
    return [
        Job(
            id=demo_id("job", planned.key, target.network.value),
            workspace_id=DEMO_WORKSPACE_ID,
            kind=PUBLISH_TARGET_JOB,
            payload=publish_target_payload(post_id=post_id, account_id=accounts[target.network].id),
            run_at=planned.scheduled_at,
        )
        for target in planned.targets
        if target.status is TargetStatus.PENDING
    ]


def stats_rows(
    *, targets: Sequence[PostTarget], networks: Mapping[uuid.UUID, Network], last_day: date
) -> list[StatsDaily]:
    """Return the figures of the Simulator of each published target, for each day from its
    publication to `last_day`.

    Args:
        targets: Targets of the demo posts; those not published get none.
        networks: Network of each social account, by id.
        last_day: Last day of figures, the day before the seed.
    """
    rows: list[StatsDaily] = []
    for target in targets:
        if target.external_id is None or target.published_at is None:
            continue
        network = networks[target.social_account_id]
        day = target.published_at.astimezone(UTC).date()
        while day <= last_day:
            age = age_in_days(published_at=target.published_at, day=day)
            figures = simulated_figures(
                external_id=target.external_id, network=network, age_days=age
            )
            rows.append(
                StatsDaily(
                    post_target_id=target.id,
                    workspace_id=target.workspace_id,
                    day=day,
                    impressions=figures.impressions,
                    interactions=figures.interactions,
                )
            )
            day += ONE_DAY
    return rows


def seed_demo(session: Session, *, now: datetime) -> SeedSummary:
    """Replace the demo workspace with the one of the catalog, as of `now`.

    Runs in the transaction of `session`, which the caller commits, and detaches the objects
    that the session held before.

    Raises:
        ValueError: When `now` has no time zone.
    """
    now = require_time_zone(now)
    planned_posts = plan_posts(now=now)
    remove_demo(session)

    users = {
        member.key: User(id=demo_id("user", member.key), email=member.email, name=member.name)
        for member in MEMBERS
    }
    session.add(Workspace(id=DEMO_WORKSPACE_ID, name=WORKSPACE_NAME))
    session.add_all(users.values())
    session.flush()

    session.add_all(
        Membership(
            id=demo_id("membership", member.key),
            workspace_id=DEMO_WORKSPACE_ID,
            user_id=users[member.key].id,
            role=member.role,
            requires_review=member.requires_review,
        )
        for member in MEMBERS
    )
    accounts = {
        account.network: SocialAccount(
            id=demo_id("account", account.network.value),
            workspace_id=DEMO_WORKSPACE_ID,
            network=account.network,
            display_name=account.display_name,
            handle=account.handle,
            expires_at=None if account.expires_in is None else now + account.expires_in,
            settings=saved_settings(account.settings),
        )
        for account in ACCOUNTS
    }
    session.add_all(accounts.values())
    rows = [post_rows(planned=planned, users=users, accounts=accounts) for planned in planned_posts]
    session.add_all(post for post, _ in rows)
    session.flush()

    children = [child for _, post_children in rows for child in post_children]
    session.add_all(children)
    targets = [child for child in children if isinstance(child, PostTarget)]
    jobs = [
        job for planned in planned_posts for job in job_rows(planned=planned, accounts=accounts)
    ]
    session.add_all(jobs)
    for job in jobs:
        note_due_time(session=session, run_at=job.run_at)
    session.flush()
    networks = {account.id: network for network, account in accounts.items()}
    session.add_all(stats_rows(targets=targets, networks=networks, last_day=previous_day(now)))
    session.flush()
    return SeedSummary(
        workspace_id=DEMO_WORKSPACE_ID,
        members=len(users),
        accounts=len(accounts),
        posts=len(planned_posts),
    )
