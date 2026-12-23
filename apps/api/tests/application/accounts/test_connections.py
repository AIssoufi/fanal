"""Tests of the connection of a social account with OAuth 2.0 and PKCE, on in-memory doubles."""

import uuid
from dataclasses import replace
from datetime import timedelta

import pytest

from fanal.application.accounts.connections import (
    ConnectionFailure,
    ConnectionOutcome,
    finish_connection,
    start_connection,
    start_reconnection,
)
from fanal.application.accounts.errors import AccountNotFoundError, AccountRoleNotAllowedError
from fanal.application.accounts.ports import GrantedAccount
from fanal.application.auth.errors import (
    DemoAccountLockedError,
    InvalidAccessTokenError,
    NoWorkspaceError,
)
from fanal.application.auth.tokens import hash_token
from fanal.domain.demo import DEMO_VISITOR_EMAIL, DemoLock
from fanal.domain.oauth import CONNECTION_LIFETIME, code_challenge_of
from fanal.domain.social_accounts import AccountSettings, AccountStatus, Network
from fanal.domain.workspaces import Role
from tests.application.accounts.fakes import (
    AUTHORIZE_URL,
    GRANT,
    NETWORK_TOKEN,
    SEAL,
    FakeConnectionServices,
    callback_of,
)
from tests.application.auth.fakes import START, FakeUser
from tests.application.posts.fakes import caller_of, workspace_of

pytestmark = pytest.mark.anyio

CAMILLE_EMAIL = "camille@maisonlumen.fr"
"""Address of Camille Roux, admin of Maison Lumen."""

CODE = "network-code"
"""Code that the network sends back in the tests."""

VERIFIER_MIN_LENGTH = 43
"""Shortest PKCE verifier that RFC 7636 allows."""

VERIFIER_MAX_LENGTH = 128
"""Longest PKCE verifier that RFC 7636 allows."""

LASTING_TOKEN = "lasting"  # noqa: S105 (token of the fake network)
"""Token of a grant without an end."""


@pytest.fixture
def fakes() -> FakeConnectionServices:
    """Doubles of the test, with the account of Camille Roux, admin of Maison Lumen."""
    fakes = FakeConnectionServices()
    fakes.posts.auth.accounts.add_user(email=CAMILLE_EMAIL)
    return fakes


@pytest.fixture
def camille(fakes: FakeConnectionServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen."""
    return fakes.posts.auth.accounts.users[CAMILLE_EMAIL]


async def connect(
    fakes: FakeConnectionServices, user: FakeUser, *, network: Network = Network.LINKEDIN
) -> str:
    """Start connecting an account of a network as a user, and return the state sent."""
    await start_connection(
        caller=caller_of(user), network=network, redirect_uri=callback_of, services=fakes.services
    )
    return fakes.last_state()


async def finish(
    fakes: FakeConnectionServices,
    *,
    state: str | None,
    network: Network = Network.LINKEDIN,
    code: str | None = CODE,
    error: str | None = None,
) -> ConnectionOutcome:
    """End a connection as the network sends the user back."""
    return await finish_connection(
        network=network, state=state, code=code, error=error, services=fakes.services
    )


def failed(failure: ConnectionFailure) -> ConnectionOutcome:
    """Return the outcome of a connection that failed."""
    return ConnectionOutcome(failure=failure)


def change_role(user: FakeUser, role: Role) -> None:
    """Give a user another role in their workspace."""
    workspace_id, name, _role = user.workspaces[0]
    user.workspaces[0] = (workspace_id, name, role)


async def test_an_admin_starts_a_connection_with_a_state_and_a_s256_challenge(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    url = await start_connection(
        caller=caller_of(camille),
        network=Network.LINKEDIN,
        redirect_uri=callback_of,
        services=fakes.services,
    )

    [authorization] = fakes.network.authorizations
    assert url == f"{AUTHORIZE_URL}/linkedin?state={authorization.state}"
    assert authorization.network is Network.LINKEDIN
    assert authorization.redirect_uri == callback_of(Network.LINKEDIN)
    assert authorization.login_hint == "Maison Lumen"
    assert list(fakes.connections.by_hash) == [hash_token(authorization.state)]
    connection = fakes.connections.by_hash[hash_token(authorization.state)]
    assert connection.workspace_id == workspace_of(camille)
    assert connection.user_id == camille.id
    assert connection.network is Network.LINKEDIN
    assert connection.account_id is None
    assert connection.redirect_uri == callback_of(Network.LINKEDIN)
    assert connection.expires_at == START + timedelta(minutes=10)
    assert connection.code_verifier_encrypted.startswith(SEAL)
    verifier = fakes.cipher.decrypt(connection.code_verifier_encrypted)
    assert VERIFIER_MIN_LENGTH <= len(verifier) <= VERIFIER_MAX_LENGTH
    assert authorization.code_challenge == code_challenge_of(verifier)
    assert fakes.posts.auth.unit_of_work.commits == 1


async def test_each_connection_draws_its_own_state_and_verifier(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    await connect(fakes, camille)
    await connect(fakes, camille)

    first, second = fakes.network.authorizations
    assert first.state != second.state
    assert first.code_challenge != second.code_challenge
    assert len(fakes.connections.by_hash) == 2


async def test_forgets_the_connections_that_expired_on_the_way(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    expired = fakes.pending()
    alive = replace(fakes.pending(), expires_at=START + timedelta(seconds=1))
    fakes.connections.by_hash = {"expired": expired, "alive": alive}

    state = await connect(fakes, camille)

    assert set(fakes.connections.by_hash) == {"alive", hash_token(state)}


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
async def test_only_an_admin_starts_a_connection(
    fakes: FakeConnectionServices, camille: FakeUser, role: Role
) -> None:
    member = fakes.posts.add_member(
        email="membre@maisonlumen.fr", workspace_id=workspace_of(camille), role=role
    )

    with pytest.raises(AccountRoleNotAllowedError):
        await connect(fakes, member)

    assert fakes.network.authorizations == []
    assert fakes.connections.by_hash == {}
    assert fakes.posts.auth.unit_of_work.commits == 0


async def test_refuses_a_caller_whose_account_is_gone(fakes: FakeConnectionServices) -> None:
    gone = FakeUser(id=uuid.uuid4(), email="parti@maisonlumen.fr", name="", password_hash=None)

    with pytest.raises(InvalidAccessTokenError):
        await connect(fakes, gone)


async def test_refuses_a_caller_without_a_workspace(fakes: FakeConnectionServices) -> None:
    alone = fakes.posts.auth.accounts.add_user(email="seule@exemple.fr", workspace=None)

    with pytest.raises(NoWorkspaceError):
        await connect(fakes, alone)


async def test_an_admin_starts_reconnecting_an_account_on_its_network(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    tiktok = fakes.posts.posts.add_account(
        workspace_id=workspace_of(camille),
        network=Network.TIKTOK,
        handle="@lumen.atelier",
        status=AccountStatus.EXPIRED,
    )

    url = await start_reconnection(
        caller=caller_of(camille),
        account_id=tiktok.id,
        redirect_uri=callback_of,
        services=fakes.services,
    )

    [authorization] = fakes.network.authorizations
    assert url == f"{AUTHORIZE_URL}/tiktok?state={authorization.state}"
    assert authorization.redirect_uri == callback_of(Network.TIKTOK)
    connection = fakes.connections.by_hash[hash_token(authorization.state)]
    assert (connection.network, connection.account_id) == (Network.TIKTOK, tiktok.id)
    assert fakes.posts.auth.unit_of_work.commits == 1


@pytest.mark.parametrize("whose", ["unknown", "another workspace"])
async def test_reconnects_only_an_account_of_the_workspace(
    fakes: FakeConnectionServices, camille: FakeUser, whose: str
) -> None:
    other = fakes.posts.posts.add_account(workspace_id=uuid.uuid4(), network=Network.X)
    account_id = uuid.uuid4() if whose == "unknown" else other.id

    with pytest.raises(AccountNotFoundError):
        await start_reconnection(
            caller=caller_of(camille),
            account_id=account_id,
            redirect_uri=callback_of,
            services=fakes.services,
        )

    assert fakes.network.authorizations == []
    assert fakes.connections.by_hash == {}


async def test_only_an_admin_reconnects_an_account(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    account = fakes.posts.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)
    editor = fakes.posts.add_member(
        email="hugo@maisonlumen.fr", workspace_id=workspace_of(camille), role=Role.EDITOR
    )

    with pytest.raises(AccountRoleNotAllowedError):
        await start_reconnection(
            caller=caller_of(editor),
            account_id=account.id,
            redirect_uri=callback_of,
            services=fakes.services,
        )


async def test_connects_the_account_that_the_network_granted(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    state = await connect(fakes, camille)
    [authorization] = fakes.network.authorizations

    outcome = await finish(fakes, state=state)

    [account] = fakes.posts.posts.accounts
    assert outcome == ConnectionOutcome(account_id=account.id)
    assert account.workspace_id == workspace_of(camille)
    assert (account.network, account.display_name, account.handle) == (
        Network.LINKEDIN,
        "Maison Lumen",
        "@maisonlumen",
    )
    assert account.token_encrypted == SEAL + NETWORK_TOKEN.encode()
    assert account.expires_at == GRANT.expires_at
    assert account.status is AccountStatus.CONNECTED
    [exchange] = fakes.network.exchanges
    assert exchange.code == CODE
    assert exchange.network is Network.LINKEDIN
    assert exchange.redirect_uri == callback_of(Network.LINKEDIN)
    assert code_challenge_of(exchange.code_verifier) == authorization.code_challenge
    assert fakes.connections.by_hash == {}
    assert fakes.posts.auth.unit_of_work.commits == 2


async def test_a_reconnection_renews_its_account_whatever_the_network_granted(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    tiktok = fakes.posts.posts.add_account(
        workspace_id=workspace_of(camille),
        network=Network.TIKTOK,
        display_name="lumen.atelier",
        handle="@lumen.atelier",
        status=AccountStatus.EXPIRED,
    )
    await start_reconnection(
        caller=caller_of(camille),
        account_id=tiktok.id,
        redirect_uri=callback_of,
        services=fakes.services,
    )

    outcome = await finish(fakes, state=fakes.last_state(), network=Network.TIKTOK)

    assert outcome == ConnectionOutcome(account_id=tiktok.id, is_reconnection=True)
    assert fakes.posts.posts.accounts == [tiktok]
    assert (tiktok.display_name, tiktok.handle) == ("lumen.atelier", "@lumen.atelier")
    assert tiktok.status is AccountStatus.CONNECTED
    assert tiktok.token_encrypted == SEAL + NETWORK_TOKEN.encode()


@pytest.mark.parametrize("status", [AccountStatus.EXPIRED, AccountStatus.DISCONNECTED])
async def test_a_new_connection_renews_the_account_of_the_same_handle_with_its_name_in_fanal(
    fakes: FakeConnectionServices, camille: FakeUser, status: AccountStatus
) -> None:
    known = fakes.posts.posts.add_account(
        workspace_id=workspace_of(camille),
        network=Network.LINKEDIN,
        display_name="Ancien nom",
        handle="@maisonlumen",
        status=status,
        settings=AccountSettings(signature="À bientôt"),
    )
    state = await connect(fakes, camille)

    outcome = await finish(fakes, state=state)

    assert outcome == ConnectionOutcome(account_id=known.id)
    assert fakes.posts.posts.accounts == [known]
    assert known.display_name == "Ancien nom"
    assert known.settings == AccountSettings(signature="À bientôt")
    assert known.status is AccountStatus.CONNECTED


async def test_a_reconnection_of_an_account_deleted_meanwhile_connects_the_grant(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    gone = fakes.posts.posts.add_account(
        workspace_id=workspace_of(camille), network=Network.LINKEDIN, handle="Page entreprise"
    )
    await start_reconnection(
        caller=caller_of(camille),
        account_id=gone.id,
        redirect_uri=callback_of,
        services=fakes.services,
    )
    fakes.posts.posts.accounts.clear()

    outcome = await finish(fakes, state=fakes.last_state())

    [account] = fakes.posts.posts.accounts
    assert outcome == ConnectionOutcome(account_id=account.id)
    assert account.id != gone.id
    assert account.handle == GRANT.handle


@pytest.mark.parametrize("state", [None, "", "unknown-state"])
async def test_a_missing_or_unknown_state_expired(
    fakes: FakeConnectionServices, camille: FakeUser, state: str | None
) -> None:
    await connect(fakes, camille)

    outcome = await finish(fakes, state=state)

    assert outcome == failed(ConnectionFailure.EXPIRED)
    assert fakes.network.exchanges == []
    assert len(fakes.connections.by_hash) == 1
    assert fakes.posts.auth.unit_of_work.commits == 2


async def test_a_state_serves_once(fakes: FakeConnectionServices, camille: FakeUser) -> None:
    state = await connect(fakes, camille)
    await finish(fakes, state=state)

    outcome = await finish(fakes, state=state)

    assert outcome == failed(ConnectionFailure.EXPIRED)
    assert len(fakes.network.exchanges) == 1
    assert len(fakes.posts.posts.accounts) == 1


@pytest.mark.parametrize(
    ("elapsed", "is_connected"),
    [
        (CONNECTION_LIFETIME - timedelta(seconds=1), True),
        (CONNECTION_LIFETIME, False),
        (CONNECTION_LIFETIME + timedelta(seconds=1), False),
    ],
)
async def test_a_connection_lasts_ten_minutes(
    fakes: FakeConnectionServices, camille: FakeUser, elapsed: timedelta, is_connected: bool
) -> None:
    state = await connect(fakes, camille)
    fakes.posts.auth.clock.advance(elapsed)

    outcome = await finish(fakes, state=state)

    assert (outcome.account_id is not None) is is_connected
    if not is_connected:
        assert outcome == failed(ConnectionFailure.EXPIRED)
        assert fakes.network.exchanges == []
    assert fakes.connections.by_hash == {}


async def test_a_state_of_another_network_expired_and_is_forgotten(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    state = await connect(fakes, camille, network=Network.LINKEDIN)

    outcome = await finish(fakes, state=state, network=Network.X)

    assert outcome == failed(ConnectionFailure.EXPIRED)
    assert fakes.network.exchanges == []
    assert await finish(fakes, state=state) == failed(ConnectionFailure.EXPIRED)


@pytest.mark.parametrize(
    ("error", "failure"),
    [
        ("access_denied", ConnectionFailure.REFUSED),
        ("server_error", ConnectionFailure.FAILED),
        ("", ConnectionFailure.FAILED),
    ],
)
async def test_an_error_of_the_network_ends_the_connection(
    fakes: FakeConnectionServices, camille: FakeUser, error: str, failure: ConnectionFailure
) -> None:
    state = await connect(fakes, camille)

    outcome = await finish(fakes, state=state, error=error)

    assert outcome == ConnectionOutcome(failure=failure, network=Network.LINKEDIN)
    assert fakes.network.exchanges == []
    assert fakes.posts.posts.accounts == []
    assert fakes.connections.by_hash == {}


@pytest.mark.parametrize("code", [None, ""])
async def test_a_return_without_a_code_failed(
    fakes: FakeConnectionServices, camille: FakeUser, code: str | None
) -> None:
    state = await connect(fakes, camille)

    outcome = await finish(fakes, state=state, code=code)

    assert outcome == failed(ConnectionFailure.FAILED)
    assert fakes.network.exchanges == []


@pytest.mark.parametrize("change", ["editor", "viewer", "gone", "other workspace", "alone"])
async def test_the_user_must_still_be_an_admin_of_the_workspace(
    fakes: FakeConnectionServices, camille: FakeUser, change: str
) -> None:
    state = await connect(fakes, camille)
    match change:
        case "editor":
            change_role(camille, Role.EDITOR)
        case "viewer":
            change_role(camille, Role.VIEWER)
        case "gone":
            del fakes.posts.auth.accounts.users[CAMILLE_EMAIL]
        case "other workspace":
            camille.workspaces[0] = (uuid.uuid4(), "Autre espace", Role.ADMIN)
        case _:
            camille.workspaces.clear()

    outcome = await finish(fakes, state=state)

    assert outcome == failed(ConnectionFailure.FAILED)
    assert fakes.network.exchanges == []
    assert fakes.posts.posts.accounts == []


async def test_a_code_that_the_network_refuses_failed(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    fakes.network.refuses = True
    state = await connect(fakes, camille)

    outcome = await finish(fakes, state=state)

    assert outcome == failed(ConnectionFailure.FAILED)
    assert fakes.posts.posts.accounts == []
    assert fakes.connections.by_hash == {}
    assert fakes.posts.auth.unit_of_work.commits == 2


async def test_a_verifier_that_cannot_be_decrypted_failed(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    state = await connect(fakes, camille)
    state_hash = hash_token(state)
    connection = fakes.connections.by_hash[state_hash]
    fakes.connections.by_hash[state_hash] = replace(connection, code_verifier_encrypted=b"altered")

    outcome = await finish(fakes, state=state)

    assert outcome == failed(ConnectionFailure.FAILED)
    assert fakes.network.exchanges == []


async def test_keeps_a_grant_without_an_end(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    fakes.network.grant = GrantedAccount(
        display_name="Maison Lumen",
        handle="@maisonlumen",
        access_token=LASTING_TOKEN,
        expires_at=None,
    )
    state = await connect(fakes, camille)

    await finish(fakes, state=state)

    [account] = fakes.posts.posts.accounts
    assert account.expires_at is None
    assert account.token_encrypted == SEAL + LASTING_TOKEN.encode()


@pytest.mark.parametrize("role", list(Role))
async def test_the_shared_demo_account_starts_no_connection_whatever_its_role(
    fakes: FakeConnectionServices, camille: FakeUser, role: Role
) -> None:
    visitor = fakes.posts.add_member(
        email=DEMO_VISITOR_EMAIL, workspace_id=workspace_of(camille), role=role
    )
    expired = fakes.posts.posts.add_account(
        workspace_id=workspace_of(camille), network=Network.TIKTOK, status=AccountStatus.EXPIRED
    )

    with pytest.raises(DemoAccountLockedError, match=DemoLock.NETWORKS):
        await connect(fakes, visitor)
    with pytest.raises(DemoAccountLockedError, match=DemoLock.NETWORKS):
        await start_reconnection(
            caller=caller_of(visitor),
            account_id=expired.id,
            redirect_uri=callback_of,
            services=fakes.services,
        )

    assert fakes.network.authorizations == []
    assert fakes.connections.by_hash == {}
    assert expired.status is AccountStatus.EXPIRED
    assert fakes.posts.auth.unit_of_work.commits == 0


async def test_the_shared_demo_account_ends_no_connection_started_before(
    fakes: FakeConnectionServices, camille: FakeUser
) -> None:
    state = await connect(fakes, camille)
    [connection] = fakes.connections.by_hash.values()
    visitor = fakes.posts.add_member(
        email=DEMO_VISITOR_EMAIL, workspace_id=workspace_of(camille), role=Role.ADMIN
    )
    fakes.connections.by_hash[hash_token(state)] = replace(connection, user_id=visitor.id)

    outcome = await finish(fakes, state=state)

    assert outcome == failed(ConnectionFailure.FAILED)
    assert fakes.network.exchanges == []
    assert fakes.posts.posts.accounts == []
