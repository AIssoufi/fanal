"""Tests of the callers of the `/internal` routes: the tokens of Cloud Scheduler, signed by the
Google of the tests, the key set of Google served on this machine, and the shared secret."""

import json
import threading
from collections.abc import Iterator
from datetime import timedelta
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

import jwt
import pytest
from cryptography.hazmat.primitives.asymmetric.rsa import RSAPublicKey
from jwt.algorithms import RSAAlgorithm

from fanal.adapters.security.google_keys import GoogleSigningKeys
from fanal.adapters.security.internal_callers import (
    InternalCallers,
    SchedulerKeysUnavailableError,
    SchedulerTokens,
)
from tests.adapters.security.scheduler_keys import (
    AUDIENCE,
    KEY_ID,
    NOW,
    SERVICE_ACCOUNT,
    FakeSigningKeys,
    google_key,
    other_key,
    scheduler_claims,
    scheduler_token,
    sign,
    unknown_key_id,
)
from tests.adapters.security.scheduler_keys import (
    INTERNAL_SECRET as SECRET,
)

pytestmark = pytest.mark.anyio


def without(claims: dict[str, Any], name: str) -> dict[str, Any]:
    """Return the claims without one of them."""
    return {key: value for key, value in claims.items() if key != name}


def scheduler_of(keys: FakeSigningKeys | None = None) -> SchedulerTokens:
    """Return the check of the tokens of Cloud Scheduler, on the key set of the tests."""
    return SchedulerTokens(
        audience=AUDIENCE, service_account=SERVICE_ACCOUNT, keys=keys or FakeSigningKeys()
    )


@pytest.mark.parametrize("issuer", ["https://accounts.google.com", "accounts.google.com"])
async def test_accepts_a_token_of_cloud_scheduler(issuer: str) -> None:
    assert await scheduler_of().accepts(scheduler_token(iss=issuer), now=NOW)


@pytest.mark.parametrize(
    "token",
    [
        scheduler_token(aud="https://api.another.test"),
        scheduler_token(aud=[]),
        scheduler_token(email="someone@gmail.com"),
        scheduler_token(email=SERVICE_ACCOUNT.upper()),
        scheduler_token(email_verified=False),
        scheduler_token(email_verified="true"),
        sign(without(scheduler_claims(), "email_verified")),
        sign(without(scheduler_claims(), "email")),
        sign(without(scheduler_claims(), "aud")),
        sign(without(scheduler_claims(), "iss")),
        sign(without(scheduler_claims(), "exp")),
        scheduler_token(iss="https://evil.test"),
        scheduler_token(exp=int(NOW.timestamp())),
        scheduler_token(exp=int((NOW - timedelta(minutes=1)).timestamp())),
        scheduler_token(exp="tomorrow"),
        sign(scheduler_claims(), key=other_key()),
        sign(scheduler_claims(), key_id=unknown_key_id()),
        sign(scheduler_claims(), key=SECRET, algorithm="HS256"),
        sign(scheduler_claims(), key="", algorithm="none"),
        SECRET,
        "",
        "not.a.token",
    ],
    ids=[
        "another audience",
        "no audience in a list",
        "another account",
        "account in capitals",
        "unverified e-mail",
        "e-mail verified as text",
        "no e-mail verification",
        "no e-mail",
        "no audience",
        "no issuer",
        "no expiry",
        "another issuer",
        "expiring now",
        "expired",
        "expiry as text",
        "signed by another key",
        "unknown key",
        "signed with a secret",
        "unsigned",
        "the secret",
        "empty",
        "malformed",
    ],
)
async def test_refuses_any_other_token(token: str) -> None:
    assert not await scheduler_of().accepts(token, now=NOW)


async def test_checks_the_expiry_against_the_clock_of_the_api() -> None:
    token = scheduler_token()

    assert await scheduler_of().accepts(token, now=NOW + timedelta(minutes=59))
    assert not await scheduler_of().accepts(token, now=NOW + timedelta(hours=1))


async def test_cannot_check_a_token_without_the_keys_of_google() -> None:
    keys = FakeSigningKeys(unreachable=True)

    with pytest.raises(SchedulerKeysUnavailableError, match="Google did not answer"):
        await scheduler_of(keys).accepts(scheduler_token(), now=NOW)


LOCALHOST = "127.0.0.1"
"""Address of the server of the key set, on this machine only."""

ANY_FREE_PORT = 0
"""Port that lets the system pick a free one."""


def key_set_of(key: RSAPublicKey) -> bytes:
    """Return a key set of Google holding one key, as Google serves it."""
    jwk: dict[str, Any] = {**RSAAlgorithm.to_jwk(key, as_dict=True)}
    jwk.update(kid=KEY_ID, alg="RS256", use="sig")
    return json.dumps({"keys": [jwk]}).encode()


class KeySetHandler(BaseHTTPRequestHandler):
    """Serves the key set of the Google of the tests at any path."""

    def do_GET(self) -> None:
        body = key_set_of(google_key().public_key())
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *args: Any) -> None:
        """Keep the requests out of the output of the tests."""


def start_key_set_server() -> ThreadingHTTPServer:
    """Start a server of the key set on a free port of this machine."""
    server = ThreadingHTTPServer((LOCALHOST, ANY_FREE_PORT), KeySetHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return server


def address_of(server: ThreadingHTTPServer) -> str:
    """Return the address of the key set of a server."""
    host, port = server.server_address[:2]
    return f"http://{host!s}:{port}/oauth2/v3/certs"


@pytest.fixture
def key_set_url() -> Iterator[str]:
    """Address of the key set of the Google of the tests, served during the test."""
    server = start_key_set_server()
    try:
        yield address_of(server)
    finally:
        server.shutdown()
        server.server_close()


@pytest.fixture
def unreachable_url() -> str:
    """Address of a key set whose server is gone, which refuses the connection."""
    server = start_key_set_server()
    url = address_of(server)
    server.shutdown()
    server.server_close()
    return url


async def test_reads_the_keys_of_google_from_their_key_set(key_set_url: str) -> None:
    keys = GoogleSigningKeys(url=key_set_url)
    scheduler = SchedulerTokens(audience=AUDIENCE, service_account=SERVICE_ACCOUNT, keys=keys)

    key = keys.key_for(scheduler_token())

    assert key.public_numbers() == google_key().public_key().public_numbers()
    assert await scheduler.accepts(scheduler_token(), now=NOW)
    assert not await scheduler.accepts(sign(scheduler_claims(), key=other_key()), now=NOW)


def test_finds_no_key_of_another_id(key_set_url: str) -> None:
    keys = GoogleSigningKeys(url=key_set_url)

    with pytest.raises(jwt.PyJWKClientError):
        keys.key_for(sign(scheduler_claims(), key_id=unknown_key_id()))


async def test_tells_a_key_set_out_of_reach(unreachable_url: str) -> None:
    keys = GoogleSigningKeys(url=unreachable_url)
    scheduler = SchedulerTokens(audience=AUDIENCE, service_account=SERVICE_ACCOUNT, keys=keys)

    with pytest.raises(SchedulerKeysUnavailableError):
        await scheduler.accepts(scheduler_token(), now=NOW)


async def test_accepts_the_shared_secret_alone() -> None:
    callers = InternalCallers(secret=SECRET, scheduler=None)

    assert await callers.accepts(SECRET, now=NOW)
    for token in (SECRET[:-1], SECRET + "0", SECRET.upper(), "", "é" * 64, scheduler_token()):
        assert not await callers.accepts(token, now=NOW)


async def test_accepts_nobody_without_a_secret_nor_cloud_scheduler() -> None:
    callers = InternalCallers(secret=None, scheduler=None)

    for token in (SECRET, "", "None", scheduler_token()):
        assert not await callers.accepts(token, now=NOW)


async def test_accepts_cloud_scheduler_and_the_secret_together() -> None:
    keys = FakeSigningKeys()
    callers = InternalCallers(secret=SECRET, scheduler=scheduler_of(keys))

    assert await callers.accepts(SECRET, now=NOW)
    assert keys.calls == []
    assert await callers.accepts(scheduler_token(), now=NOW)
    assert not await callers.accepts(scheduler_token(email="someone@gmail.com"), now=NOW)


async def test_refuses_the_secret_in_production() -> None:
    callers = InternalCallers(secret=None, scheduler=scheduler_of())

    assert not await callers.accepts(SECRET, now=NOW)
    assert await callers.accepts(scheduler_token(), now=NOW)
