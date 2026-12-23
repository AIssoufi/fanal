"""Tests of the e-mails of the queue about an account being deleted, on the migrated database: which
ones the deletion holds, and how it and a dispatcher wait for each other."""

import uuid
from collections.abc import AsyncIterator
from datetime import UTC, datetime

import anyio
import pytest
from sqlalchemy import Engine, delete, select, text
from sqlalchemy.ext.asyncio import AsyncEngine, AsyncSession, create_async_engine

from fanal.adapters.database.models import Job, User, Workspace
from fanal.adapters.database.repositories.accounts import SqlEmailAccounts
from fanal.adapters.database.repositories.jobs import SqlJobs, SqlWaitingEmails
from fanal.application.jobs.ports import JobPayload
from fanal.domain.jobs import JobStatus
from tests.adapters.database.utils import backend_pid, wait_until_blocked

pytestmark = [pytest.mark.database, pytest.mark.anyio]

NOW = datetime(2026, 12, 3, 9, 0, tzinfo=UTC)
"""Time of the tests."""

EMAIL = "camille@maisonlumen.fr"
"""Address of the account being deleted."""


@pytest.fixture
async def engine(migrated_engine: Engine) -> AsyncIterator[AsyncEngine]:
    """Async engine on the migrated database, whose rows are committed for two connections to see
    them, then deleted after the test."""
    async_engine = create_async_engine(migrated_engine.url.render_as_string(hide_password=False))
    yield async_engine
    async with async_engine.begin() as connection:
        await connection.execute(text("TRUNCATE jobs, users, workspaces CASCADE"))
    await async_engine.dispose()


@pytest.fixture
async def user_id(engine: AsyncEngine) -> uuid.UUID:
    """Account of the tests."""
    async with AsyncSession(engine) as session:
        user = User(email=EMAIL, name="Camille Roux")
        session.add(user)
        await session.flush()
        created_id = user.id
        await session.commit()
    return created_id


async def add_workspace(engine: AsyncEngine, name: str) -> uuid.UUID:
    """Add and commit a workspace."""
    async with AsyncSession(engine) as session:
        workspace = Workspace(name=name)
        session.add(workspace)
        await session.flush()
        created_id = workspace.id
        await session.commit()
    return created_id


async def add_jobs(
    engine: AsyncEngine,
    *payloads: JobPayload,
    workspace_id: uuid.UUID | None = None,
    kind: str = "send_email",
    status: JobStatus = JobStatus.QUEUED,
) -> None:
    """Add and commit jobs, due now."""
    async with AsyncSession(engine) as session:
        session.add_all(
            Job(kind=kind, payload=payload, run_at=NOW, workspace_id=workspace_id, status=status)
            for payload in payloads
        )
        await session.commit()


def name_of(payload: JobPayload) -> str:
    """Return the name that a test gave to an e-mail."""
    return str(payload["n"])


async def test_holds_the_queued_e_mails_that_may_be_about_an_account(
    engine: AsyncEngine, user_id: uuid.UUID
) -> None:
    maison = await add_workspace(engine, "Maison Lumen")
    other = await add_workspace(engine, "Atelier Morel")
    await add_jobs(engine, {"n": "of the workspace"}, workspace_id=maison)
    await add_jobs(
        engine,
        {"n": "to the account", "recipient_id": str(user_id)},
        {"n": "naming the account", "person_id": str(user_id)},
        {"n": "to the address", "to": EMAIL},
        {"n": "request of the address", "requester_email": EMAIL},
        {"n": "about another", "to": "lea@maisonlumen.fr", "person_id": str(uuid.uuid4())},
        workspace_id=other,
    )
    await add_jobs(engine, {"n": "without workspace", "to": EMAIL})
    await add_jobs(engine, {"n": "sent", "to": EMAIL}, status=JobStatus.DONE)
    await add_jobs(engine, {"n": "failed", "to": EMAIL}, status=JobStatus.FAILED)
    await add_jobs(engine, {"n": "post", "to": EMAIL}, workspace_id=maison, kind="publish_target")

    async with AsyncSession(engine) as session:
        held = await SqlWaitingEmails(session).hold_about(
            user_id=user_id, email=EMAIL, workspace_ids=[maison]
        )

    assert sorted(map(name_of, held.values())) == [
        "naming the account",
        "of the workspace",
        "request of the address",
        "to the account",
        "to the address",
        "without workspace",
    ]


async def test_holds_the_e_mails_of_an_account_without_workspace(
    engine: AsyncEngine, user_id: uuid.UUID
) -> None:
    await add_jobs(engine, {"n": "reset", "to": EMAIL})

    async with AsyncSession(engine) as session:
        held = await SqlWaitingEmails(session).hold_about(
            user_id=user_id, email=EMAIL, workspace_ids=[]
        )

    assert list(map(name_of, held.values())) == ["reset"]


async def test_drops_and_rewrites_the_e_mails_it_holds(
    engine: AsyncEngine, user_id: uuid.UUID
) -> None:
    await add_jobs(
        engine, {"n": "drop", "to": EMAIL}, {"n": "rewrite", "to": EMAIL}, {"n": "leave"}
    )

    async with AsyncSession(engine) as session:
        emails = SqlWaitingEmails(session)
        held = await emails.hold_about(user_id=user_id, email=EMAIL, workspace_ids=[])
        ids = {name_of(payload): job_id for job_id, payload in held.items()}
        await emails.drop(ids["drop"])
        await emails.rewrite(job_id=ids["rewrite"], payload={"n": "rewritten", "reviewer": None})
        await session.commit()

        left = list(await session.scalars(select(Job.payload)))
    assert sorted(left, key=name_of) == [{"n": "leave"}, {"n": "rewritten", "reviewer": None}]


async def test_waits_for_the_e_mail_that_a_dispatcher_sends(
    engine: AsyncEngine, user_id: uuid.UUID
) -> None:
    await add_jobs(engine, {"n": "being sent", "to": EMAIL})
    held: dict[uuid.UUID, JobPayload] = {}

    async with AsyncSession(engine) as dispatcher, AsyncSession(engine) as deletion:
        job = await SqlJobs(dispatcher).take_next_due(kinds={"send_email"}, now=NOW)
        assert job is not None
        pid = await backend_pid(deletion)

        async def hold() -> None:
            held.update(
                await SqlWaitingEmails(deletion).hold_about(
                    user_id=user_id, email=EMAIL, workspace_ids=[]
                )
            )

        async with anyio.create_task_group() as tasks:
            tasks.start_soon(hold)
            await wait_until_blocked(engine=engine, pid=pid)
            await SqlJobs(dispatcher).mark_done(job_id=job.id, payload={})
            await dispatcher.commit()

    assert held == {}


async def test_says_which_accounts_exist(engine: AsyncEngine, user_id: uuid.UUID) -> None:
    async with AsyncSession(engine) as session:
        accounts = SqlEmailAccounts(session)

        assert await accounts.hold_existing([user_id, uuid.uuid4()]) == {user_id}
        assert await accounts.hold_existing([]) == set()


async def test_waits_for_the_deletion_of_an_account_before_an_e_mail_leaves(
    engine: AsyncEngine, user_id: uuid.UUID
) -> None:
    existing: list[set[uuid.UUID]] = []

    async with AsyncSession(engine) as deletion, AsyncSession(engine) as dispatcher:
        await deletion.execute(delete(User).where(User.id == user_id))
        pid = await backend_pid(dispatcher)

        async def check() -> None:
            existing.append(await SqlEmailAccounts(dispatcher).hold_existing([user_id]))

        async with anyio.create_task_group() as tasks:
            tasks.start_soon(check)
            await wait_until_blocked(engine=engine, pid=pid)
            await deletion.commit()

    assert existing == [set()]
