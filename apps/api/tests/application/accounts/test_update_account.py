"""Tests of the change of the name in Fanal and of the settings of a social account, on
in-memory doubles."""

import uuid

import pytest

from fanal.application.accounts.errors import AccountNotFoundError, AccountRoleNotAllowedError
from fanal.application.accounts.update_account import (
    AccountChanges,
    changed_settings,
    update_account,
)
from fanal.application.auth.errors import DemoAccountLockedError
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DemoLock
from fanal.domain.posts import PostStatus
from fanal.domain.social_accounts import AccountSettings, AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.application.auth.fakes import FakeUser
from tests.application.posts.fakes import (
    FakePostServices,
    FakeSocialAccount,
    caller_of,
    workspace_of,
)

pytestmark = pytest.mark.anyio

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, admin of Maison Lumen."""

MOCKUP_SETTINGS = AccountSettings(
    slots=("09:30", "12:00", "18:00"),
    signature="Maison Lumen, atelier de luminaires · #maisonlumen",
    requires_review=True,
)
"""Settings of the Facebook account of the AccountSettings mockup."""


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
    """Facebook page of Maison Lumen, with the settings of the mockup."""
    return fakes.posts.add_account(
        workspace_id=workspace_of(camille), network=Network.FACEBOOK, settings=MOCKUP_SETTINGS
    )


async def change(
    fakes: FakePostServices, user: FakeUser, account_id: uuid.UUID, changes: AccountChanges
) -> None:
    """Change an account as a user."""
    await update_account(
        caller=caller_of(user),
        account_id=account_id,
        changes=changes,
        services=fakes.account_services,
    )


async def test_changes_the_name_in_fanal_and_every_setting(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount
) -> None:
    fakes.posts.add_post(
        workspace_id=workspace_of(camille),
        status=PostStatus.SCHEDULED,
        accounts=[facebook],
        updated_at=fakes.auth.clock.now(),
    )
    changes = AccountChanges(
        display_name="  Lumen Boutique  ",
        slots=("20:00", "08:00", "20:00"),
        signature="  À bientôt \n",
        requires_review=False,
    )

    updated = await update_account(
        caller=caller_of(camille),
        account_id=facebook.id,
        changes=changes,
        services=fakes.account_services,
    )

    expected = AccountSettings(slots=("08:00", "20:00"), signature="À bientôt")
    assert (updated.account.display_name, updated.account.settings) == ("Lumen Boutique", expected)
    assert updated.account.handle == "@maisonlumen"
    assert updated.activity.scheduled == 1
    assert (facebook.display_name, facebook.settings) == ("Lumen Boutique", expected)
    assert facebook.updated_at == fakes.auth.clock.now()
    assert fakes.auth.unit_of_work.commits == 1


async def test_keeps_what_the_changes_leave_out(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount
) -> None:
    await change(fakes, camille, facebook.id, AccountChanges())

    assert (facebook.display_name, facebook.settings) == ("Maison Lumen", MOCKUP_SETTINGS)
    assert fakes.auth.unit_of_work.commits == 1


async def test_keeps_the_name_when_a_blank_one_comes(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount
) -> None:
    await change(fakes, camille, facebook.id, AccountChanges(display_name="   "))

    assert facebook.display_name == "Maison Lumen"


@pytest.mark.parametrize("signature", ["", " \n "])
async def test_empties_the_slots_and_the_signature(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount, signature: str
) -> None:
    await change(fakes, camille, facebook.id, AccountChanges(slots=(), signature=signature))

    assert facebook.settings == AccountSettings(slots=(), signature="", requires_review=True)


@pytest.mark.parametrize(
    ("changes", "expected"),
    [
        (AccountChanges(), MOCKUP_SETTINGS),
        (
            AccountChanges(slots=("07:00",)),
            AccountSettings(
                slots=("07:00",), signature=MOCKUP_SETTINGS.signature, requires_review=True
            ),
        ),
        (
            AccountChanges(requires_review=False),
            AccountSettings(slots=MOCKUP_SETTINGS.slots, signature=MOCKUP_SETTINGS.signature),
        ),
    ],
)
def test_changes_only_the_settings_given(
    changes: AccountChanges, expected: AccountSettings
) -> None:
    assert changed_settings(settings=MOCKUP_SETTINGS, changes=changes) == expected


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_only_an_admin_changes_an_account(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount, role: Role
) -> None:
    member = fakes.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(AccountRoleNotAllowedError):
        await change(fakes, member, facebook.id, AccountChanges(display_name="Pris"))

    assert facebook.display_name == "Maison Lumen"
    assert fakes.auth.unit_of_work.commits == 0


async def test_changes_no_account_of_another_workspace_nor_a_disconnected_one(
    fakes: FakePostServices, camille: FakeUser
) -> None:
    other = fakes.auth.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = fakes.posts.add_account(workspace_id=workspace_of(other), network=Network.X)
    gone = fakes.posts.add_account(
        workspace_id=workspace_of(camille), network=Network.X, status=AccountStatus.DISCONNECTED
    )

    for account in (theirs, gone):
        with pytest.raises(AccountNotFoundError):
            await change(fakes, camille, account.id, AccountChanges(display_name="Pris"))
        assert account.display_name == "Maison Lumen"
    with pytest.raises(AccountNotFoundError):
        await change(fakes, camille, uuid.uuid4(), AccountChanges())
    assert fakes.auth.unit_of_work.commits == 0


@pytest.mark.parametrize("role", list(Role))
async def test_refuses_the_shared_demo_account_whatever_its_role(
    fakes: FakePostServices, camille: FakeUser, facebook: FakeSocialAccount, role: Role
) -> None:
    visitor = fakes.add_member(
        email=DEMO_VISITOR_EMAIL, workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(DemoAccountLockedError, match=DemoLock.NETWORKS):
        await change(fakes, visitor, facebook.id, AccountChanges(display_name="Pris"))

    assert facebook.display_name == "Maison Lumen"
    assert fakes.auth.unit_of_work.commits == 0
