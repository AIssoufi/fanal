"""Tests of the disconnection of a social account, on in-memory doubles: the account leaves the
list, its posts waiting on it go back to the drafts, and those published on it stay."""

import uuid

import pytest

from fanal.application.accounts.disconnect_account import disconnect_account
from fanal.application.accounts.errors import AccountNotFoundError, AccountRoleNotAllowedError
from fanal.application.accounts.list_accounts import list_accounts
from fanal.application.auth.errors import DemoAccountLockedError
from fanal.application.publishing.jobs import PUBLISH_TARGET_JOB, publish_target_payload
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DemoLock
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import AccountSettings, AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeUser
from tests.application.posts.fakes import (
    FakePost,
    FakePostServices,
    FakeSocialAccount,
    caller_of,
    workspace_of,
)

pytestmark = pytest.mark.anyio

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, admin of Maison Lumen."""


@pytest.fixture
def fakes() -> FakePostServices:
    """Doubles of the test, with the account of Camille Roux, admin of Maison Lumen."""
    fakes = FakePostServices()
    fakes.auth.accounts.add_user(email=CAMILLE_EMAIL)
    return fakes


@pytest.fixture
def camille(fakes: FakePostServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.auth.accounts.users[CAMILLE_EMAIL]


@pytest.fixture
def facebook(fakes: FakePostServices, camille: FakeUser) -> FakeSocialAccount:
    """Facebook page of Maison Lumen, the account to disconnect, with a token and settings."""
    account = fakes.posts.add_account(
        workspace_id=workspace_of(camille),
        network=Network.FACEBOOK,
        expires_at=fakes.auth.clock.now(),
        settings=AccountSettings(signature="À bientôt"),
    )
    account.token_encrypted = b"sealed"
    return account


@pytest.fixture
def linkedin(fakes: FakePostServices, camille: FakeUser) -> FakeSocialAccount:
    """LinkedIn page of Maison Lumen, which stays."""
    return fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.LINKEDIN)


async def add_post(
    fakes: FakePostServices,
    *,
    workspace_id: uuid.UUID,
    status: PostStatus,
    accounts: list[FakeSocialAccount],
) -> FakePost:
    """Save a post on accounts, with a queued job per target when it is scheduled."""
    post = fakes.posts.add_post(
        workspace_id=workspace_id,
        status=status,
        accounts=accounts,
        updated_at=fakes.auth.clock.now(),
    )
    if status is PostStatus.SCHEDULED:
        for account in accounts:
            await fakes.auth.jobs.enqueue(
                kind=PUBLISH_TARGET_JOB,
                payload=publish_target_payload(post_id=post.id, account_id=account.id),
                run_at=fakes.auth.clock.now(),
                workspace_id=workspace_id,
            )
    return post


def queued_posts(fakes: FakePostServices) -> set[str]:
    """Return the ids of the posts that still have a queued job."""
    return {str(job.payload["post_id"]) for job in fakes.auth.jobs.jobs}


async def disconnect(fakes: FakePostServices, user: FakeUser, account_id: uuid.UUID) -> None:
    """Disconnect an account as a user."""
    await disconnect_account(
        caller=caller_of(user), account_id=account_id, services=fakes.account_services
    )


async def test_disconnects_the_account_which_leaves_the_list(
    fakes: FakePostServices,
    camille: FakeUser,
    facebook: FakeSocialAccount,
    linkedin: FakeSocialAccount,
) -> None:
    await disconnect(fakes, camille, facebook.id)

    assert facebook.status is AccountStatus.DISCONNECTED
    assert (facebook.token_encrypted, facebook.expires_at) == (None, None)
    assert facebook.updated_at == fakes.auth.clock.now()
    assert facebook.settings == AccountSettings(signature="À bientôt")
    listed = await list_accounts(caller=caller_of(camille), services=fakes.account_services)
    assert [item.account.id for item in listed] == [linkedin.id]
    assert fakes.auth.unit_of_work.commits == 1


async def test_sends_the_scheduled_posts_on_it_back_to_the_drafts(
    fakes: FakePostServices,
    camille: FakeUser,
    facebook: FakeSocialAccount,
    linkedin: FakeSocialAccount,
) -> None:
    workspace_id = workspace_of(camille)
    both = await add_post(
        fakes, workspace_id=workspace_id, status=PostStatus.SCHEDULED, accounts=[facebook, linkedin]
    )
    alone = await add_post(
        fakes, workspace_id=workspace_id, status=PostStatus.SCHEDULED, accounts=[facebook]
    )
    elsewhere = await add_post(
        fakes, workspace_id=workspace_id, status=PostStatus.SCHEDULED, accounts=[linkedin]
    )

    await disconnect(fakes, camille, facebook.id)

    assert (both.status, both.account_ids) == (PostStatus.DRAFT, [linkedin.id])
    assert (alone.status, alone.account_ids) == (PostStatus.DRAFT, [])
    assert (elsewhere.status, elsewhere.account_ids) == (PostStatus.SCHEDULED, [linkedin.id])
    assert queued_posts(fakes) == {str(elsewhere.id)}
    assert fakes.posts.locked == sorted([both.id, alone.id])


async def test_sends_a_failed_post_back_to_the_drafts_with_its_other_targets_pending(
    fakes: FakePostServices,
    camille: FakeUser,
    facebook: FakeSocialAccount,
    linkedin: FakeSocialAccount,
) -> None:
    x = fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)
    failed = await add_post(
        fakes,
        workspace_id=workspace_of(camille),
        status=PostStatus.FAILED,
        accounts=[facebook, linkedin, x],
    )
    failed.target_statuses = {
        facebook.id: TargetStatus.FAILED,
        linkedin.id: TargetStatus.FAILED,
        x.id: TargetStatus.PUBLISHED,
    }

    await disconnect(fakes, camille, facebook.id)

    assert failed.status is PostStatus.DRAFT
    assert failed.account_ids == [linkedin.id, x.id]
    assert failed.target_statuses == {
        linkedin.id: TargetStatus.PENDING,
        x.id: TargetStatus.PUBLISHED,
    }


@pytest.mark.parametrize(
    "status", [PostStatus.DRAFT, PostStatus.PENDING_REVIEW, PostStatus.CHANGES_REQUESTED]
)
async def test_takes_the_account_out_of_a_post_not_scheduled_and_keeps_its_status(
    fakes: FakePostServices,
    camille: FakeUser,
    facebook: FakeSocialAccount,
    linkedin: FakeSocialAccount,
    status: PostStatus,
) -> None:
    post = await add_post(
        fakes, workspace_id=workspace_of(camille), status=status, accounts=[facebook, linkedin]
    )

    await disconnect(fakes, camille, facebook.id)

    assert (post.status, post.account_ids) == (status, [linkedin.id])


async def test_keeps_the_posts_published_on_it(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount
) -> None:
    published = await add_post(
        fakes, workspace_id=workspace_of(camille), status=PostStatus.PUBLISHED, accounts=[facebook]
    )
    fakes.posts.publish_target(published, facebook, published_at=fakes.auth.clock.now())

    await disconnect(fakes, camille, facebook.id)

    assert published.status is PostStatus.PUBLISHED
    assert published.account_ids == [facebook.id]
    assert published.target_statuses == {facebook.id: TargetStatus.PUBLISHED}
    assert fakes.posts.locked == []


async def test_touches_no_post_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = fakes.posts.add_account(workspace_id=workspace_of(other), network=Network.FACEBOOK)
    their_post = await add_post(
        fakes, workspace_id=workspace_of(other), status=PostStatus.SCHEDULED, accounts=[theirs]
    )

    await disconnect(fakes, camille, facebook.id)

    assert (their_post.status, their_post.account_ids) == (PostStatus.SCHEDULED, [theirs.id])
    assert queued_posts(fakes) == {str(their_post.id)}
    assert theirs.status is AccountStatus.CONNECTED


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_only_an_admin_disconnects_an_account(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount, role: Role
) -> None:
    member = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=role
    )
    post = await add_post(
        fakes, workspace_id=workspace_of(camille), status=PostStatus.SCHEDULED, accounts=[facebook]
    )

    with pytest.raises(AccountRoleNotAllowedError):
        await disconnect(fakes, member, facebook.id)

    assert facebook.status is AccountStatus.CONNECTED
    assert (post.status, post.account_ids) == (PostStatus.SCHEDULED, [facebook.id])
    assert fakes.auth.unit_of_work.commits == 0


async def test_finds_no_account_disconnected_already_unknown_or_of_another_workspace(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = fakes.posts.add_account(workspace_id=workspace_of(other), network=Network.X)
    await disconnect(fakes, camille, facebook.id)

    for account_id in (facebook.id, theirs.id, uuid.uuid4()):
        with pytest.raises(AccountNotFoundError):
            await disconnect(fakes, camille, account_id)

    assert theirs.status is AccountStatus.CONNECTED
    assert fakes.auth.unit_of_work.commits == 1


@pytest.mark.parametrize("role", list(Role))
async def test_refuses_the_shared_demo_account_whatever_its_role(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount, role: Role
) -> None:
    visitor = fakes.add_member(
        email=DEMO_VISITOR_EMAIL, workspace_id=workspace_of(camille), role=role
    )
    post = await add_post(
        fakes, workspace_id=workspace_of(camille), status=PostStatus.SCHEDULED, accounts=[facebook]
    )

    with pytest.raises(DemoAccountLockedError, match=DemoLock.NETWORKS):
        await disconnect(fakes, visitor, facebook.id)

    assert facebook.status is AccountStatus.CONNECTED
    assert (post.status, post.account_ids) == (PostStatus.SCHEDULED, [facebook.id])
    assert fakes.auth.unit_of_work.commits == 0
