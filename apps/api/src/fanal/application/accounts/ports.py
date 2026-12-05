"""What the use cases of the social accounts read and depend on."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime
from typing import Protocol

from fanal.application.auth.ports import Clock, StoredProfile, UnitOfWork
from fanal.application.jobs.ports import JobQueue
from fanal.application.members import MemberDirectory
from fanal.domain.posts import PostStatus
from fanal.domain.social_accounts import AccountSettings, AccountStatus, Network


@dataclass(frozen=True)
class StoredSocialAccount:
    """Social account connected to a workspace, without its token."""

    id: uuid.UUID
    network: Network
    display_name: str
    """Name of the account on the network, such as "Maison Lumen"."""
    handle: str
    """Handle of the account on the network, such as "@maisonlumen"."""
    status: AccountStatus
    """Status the account was saved with; `current_status` tells it now, from its end."""
    expires_at: datetime | None = None
    """End of its token, after which the account needs to be reconnected; none when it lasts."""
    settings: AccountSettings = field(default_factory=AccountSettings)
    """Settings of the account in Fanal: its usual slots, its signature, its review."""


@dataclass(frozen=True)
class GrantedAccount:
    """Account that a network let Fanal publish to, with the token it gave."""

    display_name: str
    """Name of the account on the network, such as "Maison Lumen"."""
    handle: str
    """Handle of the account on the network, such as "@maisonlumen"."""
    access_token: str
    """Token that publishes on the account, which the database keeps encrypted."""
    expires_at: datetime | None
    """End of the token, after which the account needs to be reconnected; none when it lasts."""


@dataclass(frozen=True)
class AccountActivity:
    """What went out and what waits on a social account."""

    published: int = 0
    """Posts published on the account since a time, such as the start of the month."""
    scheduled: int = 0
    """Scheduled posts that wait to go out on the account."""


@dataclass(frozen=True)
class ListedAccount:
    """Social account of the list of the accounts, with its activity of the month."""

    account: StoredSocialAccount
    activity: AccountActivity


class SocialAccountRepository(Protocol):
    """Social accounts of the workspaces."""

    async def list_for_workspace(self, workspace_id: uuid.UUID) -> list[StoredSocialAccount]:
        """Return the accounts of a workspace, but the disconnected ones, in the order of the
        networks of the design system, then by name."""
        ...

    async def count_activity(
        self, *, workspace_id: uuid.UUID, published_since: datetime
    ) -> dict[uuid.UUID, AccountActivity]:
        """Return the activity of the accounts of a workspace that have any, by id: the posts
        published on each since a time, and its scheduled posts that wait to go out."""
        ...

    async def find_account(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> StoredSocialAccount | None:
        """Return the account of an id in a workspace, or none, whether it does not exist,
        belongs to another workspace or was disconnected."""
        ...

    async def save_settings(
        self,
        *,
        workspace_id: uuid.UUID,
        account_id: uuid.UUID,
        display_name: str,
        settings: AccountSettings,
        now: datetime,
    ) -> None:
        """Save the name of an account in Fanal and its settings, changed at `now`."""
        ...

    async def disconnect(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID, now: datetime
    ) -> None:
        """Mark an account as disconnected and forget its token and its end, at `now`."""
        ...

    async def save_grant(
        self,
        *,
        workspace_id: uuid.UUID,
        network: Network,
        account_id: uuid.UUID | None,
        grant: GrantedAccount,
        token_encrypted: bytes,
        now: datetime,
    ) -> uuid.UUID:
        """Connect the account that a network granted, and return its id.

        With the id of an account of the workspace, the grant renews its token, whatever account
        the network granted. Without one, or when that account is gone, it renews the account of
        the workspace that has the same network and handle, a disconnected one included, or adds
        a new one with the name and the handle of the grant. A renewed account keeps its name in
        Fanal and its settings. Either way the account is connected, with the encrypted token
        and its end.
        """
        ...


@dataclass(frozen=True)
class PendingConnection:
    """Connection of a social account that waits for the network to send the user back."""

    workspace_id: uuid.UUID
    user_id: uuid.UUID
    """Admin who started it, who must still be one when it ends."""
    network: Network
    account_id: uuid.UUID | None
    """Account that it reconnects; none for a new account."""
    code_verifier_encrypted: bytes
    """PKCE verifier of the connection, encrypted as the tokens are."""
    redirect_uri: str
    """Address that the network sends the user back to, which the exchange of the code repeats."""
    expires_at: datetime


class ConnectionRepository(Protocol):
    """Connections of social accounts on their way, found by the hash of their state."""

    async def add(self, *, connection: PendingConnection, state_hash: str) -> None:
        """Keep a connection under the hash of its state."""
        ...

    async def take(self, state_hash: str) -> PendingConnection | None:
        """Return the connection of a state hash and forget it, so that a state serves once; none
        when there is no such connection."""
        ...

    async def delete_expired(self, now: datetime) -> None:
        """Forget the connections that ended before now, whose user never came back."""
        ...


class OAuthProvider(Protocol):
    """Authorization server of the networks: the Simulator for now, a real network later."""

    def authorize_url(
        self,
        *,
        network: Network,
        state: str,
        code_challenge: str,
        redirect_uri: str,
        login_hint: str,
    ) -> str:
        """Return the address where the user lets Fanal publish to an account of the network."""
        ...

    async def exchange_code(
        self, *, network: Network, code: str, code_verifier: str, redirect_uri: str
    ) -> GrantedAccount:
        """Return the account and the token that a code of the network is worth.

        Raises:
            GrantRefusedError: When the network refuses the code: unknown, expired, of another
                network or address, or whose challenge the verifier does not match.
        """
        ...


class TokenCipher(Protocol):
    """Encryption of the tokens of the networks, with a key kept out of the database."""

    def encrypt(self, value: str) -> bytes:
        """Return a value encrypted."""
        ...

    def decrypt(self, value: bytes) -> str:
        """Return a value that `encrypt` encrypted.

        Raises:
            ValueError: When the value was not encrypted with this key, or was altered.
        """
        ...


class AccountMembers(MemberDirectory, Protocol):
    """Users and their workspace, with the time zone of their profile."""

    async def find_profile(self, user_id: uuid.UUID) -> StoredProfile | None:
        """Return the profile of a user, or none."""
        ...


class AccountPostRepository(Protocol):
    """Posts of the workspaces, as the disconnection of an account changes them."""

    async def find_posts_on_account_for_update(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> list[tuple[uuid.UUID, PostStatus]]:
        """Return the posts of a workspace that have a target on the account not yet published,
        with their status, their rows locked until the end of the transaction."""
        ...

    async def remove_account_targets(
        self, *, workspace_id: uuid.UUID, account_id: uuid.UUID
    ) -> None:
        """Remove the targets on an account that are not published: those published stay, with
        their statistics."""
        ...

    async def save_status(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, status: PostStatus, now: datetime
    ) -> None:
        """Change the status of a post of a workspace, changed at `now`."""
        ...

    async def reset_failed_targets(
        self, *, workspace_id: uuid.UUID, post_id: uuid.UUID, now: datetime
    ) -> list[uuid.UUID]:
        """Make the failed targets of a post pending again and return their accounts."""
        ...


@dataclass(frozen=True)
class AccountServices:
    """Everything that the use cases of the social accounts depend on."""

    accounts: SocialAccountRepository
    members: AccountMembers
    posts: AccountPostRepository
    """Posts that the disconnection of an account sends back to the drafts."""
    jobs: JobQueue
    """Queue of the jobs that publish the scheduled posts."""
    clock: Clock
    unit_of_work: UnitOfWork


@dataclass(frozen=True)
class ConnectionServices:
    """Everything that the connection of a social account depends on."""

    accounts: SocialAccountRepository
    members: MemberDirectory
    connections: ConnectionRepository
    provider: OAuthProvider
    cipher: TokenCipher
    clock: Clock
    unit_of_work: UnitOfWork
