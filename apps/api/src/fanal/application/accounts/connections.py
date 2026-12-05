"""Connecting a social account with OAuth 2.0 and PKCE: the start, which sends an admin to the
network, and the end, when the network sends them back with a code."""

import secrets
import uuid
from collections.abc import Callable
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from fanal.application.accounts.errors import (
    AccountNotFoundError,
    AccountRoleNotAllowedError,
    GrantRefusedError,
)
from fanal.application.accounts.ports import ConnectionServices, PendingConnection
from fanal.application.auth.ports import AccessClaims, SessionIdentity
from fanal.application.auth.tokens import draw_token, hash_token
from fanal.application.members import find_member
from fanal.domain.oauth import CONNECTION_LIFETIME, VERIFIER_BYTES, code_challenge_of
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role

RedirectUri = Callable[[Network], str]
"""Address of the API that a network sends the user back to, by network."""

ACCESS_DENIED = "access_denied"
"""Error that a network sends back when the user refused (RFC 6749, section 4.1.2.1)."""


class ConnectionFailure(StrEnum):
    """Why a connection did not end with an account."""

    REFUSED = "refused"
    """The user did not let Fanal publish on the network."""
    EXPIRED = "expired"
    """The state is unknown, served already, of another network, or came back too late."""
    FAILED = "failed"
    """The network sent another error or refused the code, or the user is no longer an admin of
    the workspace."""


@dataclass(frozen=True)
class ConnectionOutcome:
    """End of a connection: the account it connected, or why it failed."""

    account_id: uuid.UUID | None = None
    failure: ConnectionFailure | None = None
    is_reconnection: bool = False
    """Whether it renewed the account that the admin chose to reconnect; false when that account
    was gone and the grant connected another."""


async def find_account_admin(
    *, caller: AccessClaims, services: ConnectionServices
) -> SessionIdentity:
    """Return the caller, an admin of their workspace.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        AccountRoleNotAllowedError: When the caller is not an admin.
    """
    member = await find_member(caller=caller, members=services.members)
    if member.role is not Role.ADMIN:
        raise AccountRoleNotAllowedError
    return member


async def begin_connection(
    *,
    admin: SessionIdentity,
    network: Network,
    account_id: uuid.UUID | None,
    redirect_uri: str,
    services: ConnectionServices,
) -> str:
    """Keep a new connection for ten minutes and return the address of the network.

    The state, random, travels through the network and back; the database keeps its hash only. The
    PKCE verifier stays in the database, encrypted: the network sees its challenge alone. The
    connections that expired meanwhile are forgotten on the way.
    """
    now = services.clock.now()
    await services.connections.delete_expired(now)
    state = draw_token()
    verifier = secrets.token_urlsafe(VERIFIER_BYTES)
    connection = PendingConnection(
        workspace_id=admin.workspace_id,
        user_id=admin.user_id,
        network=network,
        account_id=account_id,
        code_verifier_encrypted=services.cipher.encrypt(verifier),
        redirect_uri=redirect_uri,
        expires_at=now + CONNECTION_LIFETIME,
    )
    await services.connections.add(connection=connection, state_hash=hash_token(state))
    await services.unit_of_work.commit()
    return services.provider.authorize_url(
        network=network,
        state=state,
        code_challenge=code_challenge_of(verifier),
        redirect_uri=redirect_uri,
        login_hint=admin.workspace_name,
    )


async def start_connection(
    *,
    caller: AccessClaims,
    network: Network,
    redirect_uri: RedirectUri,
    services: ConnectionServices,
) -> str:
    """Start connecting a new account of a network to the workspace of the caller, and return the
    address of the network where the caller lets Fanal publish.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        AccountRoleNotAllowedError: When the caller is not an admin.
    """
    admin = await find_account_admin(caller=caller, services=services)
    return await begin_connection(
        admin=admin,
        network=network,
        account_id=None,
        redirect_uri=redirect_uri(network),
        services=services,
    )


async def start_reconnection(
    *,
    caller: AccessClaims,
    account_id: uuid.UUID,
    redirect_uri: RedirectUri,
    services: ConnectionServices,
) -> str:
    """Start renewing the token of an account of the workspace of the caller, whatever its status,
    and return the address of its network.

    Raises:
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
        AccountRoleNotAllowedError: When the caller is not an admin.
        AccountNotFoundError: When the workspace has no social account of this id.
    """
    admin = await find_account_admin(caller=caller, services=services)
    account = await services.accounts.find_account(
        workspace_id=admin.workspace_id, account_id=account_id
    )
    if account is None:
        raise AccountNotFoundError
    return await begin_connection(
        admin=admin,
        network=account.network,
        account_id=account.id,
        redirect_uri=redirect_uri(account.network),
        services=services,
    )


def is_alive(*, connection: PendingConnection, network: Network, now: datetime) -> bool:
    """Tell whether a connection comes back in time, from the network it started on."""
    return connection.expires_at > now and connection.network is network


async def is_still_admin(*, connection: PendingConnection, services: ConnectionServices) -> bool:
    """Tell whether the user who started a connection is still an admin of its workspace."""
    identity = await services.members.find_identity(connection.user_id)
    if identity is None:
        return False
    is_same_workspace = identity.workspace_id == connection.workspace_id
    return is_same_workspace and identity.role is Role.ADMIN


async def finish_connection(
    *,
    network: Network,
    state: str | None,
    code: str | None,
    error: str | None,
    services: ConnectionServices,
) -> ConnectionOutcome:
    """End a connection when the network sends the user back, and connect the account it granted.

    The state serves once, within ten minutes, for the network it started on: it is forgotten
    whatever the outcome. The network may send an error instead of a code, such as
    `access_denied` when the user refused. The user who started the connection must still be an
    admin of the workspace. The code is exchanged with the PKCE verifier, and the token kept
    encrypted: a reconnection renews its account, a new connection renews the account of the same
    handle on the network, or adds one.
    """
    outcome = await settle_connection(
        network=network, state=state, code=code, error=error, services=services
    )
    await services.unit_of_work.commit()
    return outcome


async def settle_connection(
    *,
    network: Network,
    state: str | None,
    code: str | None,
    error: str | None,
    services: ConnectionServices,
) -> ConnectionOutcome:
    """Take the connection of a state, and connect the account its code is worth: the steps of
    `finish_connection`, before the commit."""
    if not state:
        return ConnectionOutcome(failure=ConnectionFailure.EXPIRED)
    connection = await services.connections.take(hash_token(state))
    now = services.clock.now()
    if connection is None or not is_alive(connection=connection, network=network, now=now):
        return ConnectionOutcome(failure=ConnectionFailure.EXPIRED)
    if error is not None:
        is_refusal = error == ACCESS_DENIED
        failure = ConnectionFailure.REFUSED if is_refusal else ConnectionFailure.FAILED
        return ConnectionOutcome(failure=failure)
    if not code or not await is_still_admin(connection=connection, services=services):
        return ConnectionOutcome(failure=ConnectionFailure.FAILED)
    try:
        verifier = services.cipher.decrypt(connection.code_verifier_encrypted)
        grant = await services.provider.exchange_code(
            network=network,
            code=code,
            code_verifier=verifier,
            redirect_uri=connection.redirect_uri,
        )
    except (GrantRefusedError, ValueError):
        return ConnectionOutcome(failure=ConnectionFailure.FAILED)
    account_id = await services.accounts.save_grant(
        workspace_id=connection.workspace_id,
        network=network,
        account_id=connection.account_id,
        grant=grant,
        token_encrypted=services.cipher.encrypt(grant.access_token),
        now=now,
    )
    return ConnectionOutcome(
        account_id=account_id, is_reconnection=account_id == connection.account_id
    )
