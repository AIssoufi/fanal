"""In-memory doubles of the connection of a social account: the connections on their way, the
network, and the encryption of the tokens."""

import uuid
from dataclasses import dataclass, field
from datetime import datetime, timedelta

from fanal.application.accounts.errors import GrantRefusedError
from fanal.application.accounts.ports import (
    ConnectionServices,
    GrantedAccount,
    PendingConnection,
)
from fanal.domain.social_accounts import Network
from tests.application.auth.fakes import START
from tests.application.posts.fakes import FakePostServices

SEAL = b"sealed:"
"""Start of the values that `SealingCipher` encrypts."""

NETWORK_TOKEN = "network-token"  # noqa: S105 (token of the fake network)
"""Token that `FakeNetwork` grants."""

GRANT = GrantedAccount(
    display_name="Maison Lumen",
    handle="@maisonlumen",
    access_token=NETWORK_TOKEN,
    expires_at=START + timedelta(days=60),
)
"""Account that `FakeNetwork` grants by default."""

AUTHORIZE_URL = "https://network.test/authorize"
"""Start of the addresses of `FakeNetwork`."""


def callback_of(network: Network) -> str:
    """Return the address of the API that a network sends the user back to, in the tests."""
    return f"https://api.test/accounts/callback/{network.value}"


@dataclass
class InMemoryConnections:
    """Connections on their way, by hash of their state."""

    by_hash: dict[str, PendingConnection] = field(default_factory=dict)

    async def add(self, *, connection: PendingConnection, state_hash: str) -> None:
        self.by_hash[state_hash] = connection

    async def take(self, state_hash: str) -> PendingConnection | None:
        return self.by_hash.pop(state_hash, None)

    async def delete_expired(self, now: datetime) -> None:
        self.by_hash = {
            state_hash: connection
            for state_hash, connection in self.by_hash.items()
            if connection.expires_at > now
        }


class SealingCipher:
    """Cipher that keeps the values readable behind a seal, and refuses any other value."""

    def encrypt(self, value: str) -> bytes:
        return SEAL + value.encode()

    def decrypt(self, value: bytes) -> str:
        if not value.startswith(SEAL):
            raise ValueError("Not sealed.")
        return value.removeprefix(SEAL).decode()


@dataclass(frozen=True)
class Authorization:
    """Request that `FakeNetwork` received to authorize Fanal."""

    network: Network
    state: str
    code_challenge: str
    redirect_uri: str
    login_hint: str


@dataclass(frozen=True)
class Exchange:
    """Code that `FakeNetwork` was asked to exchange."""

    network: Network
    code: str
    code_verifier: str
    redirect_uri: str


@dataclass
class FakeNetwork:
    """Network that records what it was asked, and grants `grant` unless it refuses."""

    grant: GrantedAccount = GRANT
    refuses: bool = False
    authorizations: list[Authorization] = field(default_factory=list)
    exchanges: list[Exchange] = field(default_factory=list)

    def authorize_url(
        self,
        *,
        network: Network,
        state: str,
        code_challenge: str,
        redirect_uri: str,
        login_hint: str,
    ) -> str:
        self.authorizations.append(
            Authorization(
                network=network,
                state=state,
                code_challenge=code_challenge,
                redirect_uri=redirect_uri,
                login_hint=login_hint,
            )
        )
        return f"{AUTHORIZE_URL}/{network.value}?state={state}"

    async def exchange_code(
        self, *, network: Network, code: str, code_verifier: str, redirect_uri: str
    ) -> GrantedAccount:
        self.exchanges.append(
            Exchange(
                network=network, code=code, code_verifier=code_verifier, redirect_uri=redirect_uri
            )
        )
        if self.refuses:
            raise GrantRefusedError
        return self.grant


@dataclass
class FakeConnectionServices:
    """Doubles of a test of the connections, on the doubles of the posts."""

    posts: FakePostServices = field(default_factory=FakePostServices)
    connections: InMemoryConnections = field(default_factory=InMemoryConnections)
    network: FakeNetwork = field(default_factory=FakeNetwork)
    cipher: SealingCipher = field(default_factory=SealingCipher)

    @property
    def services(self) -> ConnectionServices:
        """Services of the connection, on these doubles."""
        return ConnectionServices(
            accounts=self.posts.posts,
            members=self.posts.auth.accounts,
            connections=self.connections,
            provider=self.network,
            cipher=self.cipher,
            clock=self.posts.auth.clock,
            unit_of_work=self.posts.auth.unit_of_work,
        )

    def last_state(self) -> str:
        """Return the state of the last authorization that the network received."""
        return self.network.authorizations[-1].state

    def pending(self, *, network: Network = Network.LINKEDIN) -> PendingConnection:
        """Return a connection on its way, as a test sets it up."""
        return PendingConnection(
            workspace_id=uuid.uuid4(),
            user_id=uuid.uuid4(),
            network=network,
            account_id=None,
            code_verifier_encrypted=self.cipher.encrypt("verifier"),
            redirect_uri=callback_of(network),
            expires_at=START,
        )
