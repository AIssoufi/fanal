"""Tests of the proof with Google before a deletion, on in-memory doubles and a Google of the
tests: what the user brings back proves who they are, once, for the account they started from, and
never opens a session."""

import uuid
from dataclasses import replace
from datetime import timedelta

import pytest

from fanal.adapters.security.sign_in_seal import JwtSignInSeal
from fanal.application.auth.google_sign_in import (
    DELETION_STATE_PREFIX,
    GoogleCallback,
    GoogleSignInFailure,
    GoogleSignInOutcome,
    GoogleSignInStart,
    begin_google_sign_in,
    finish_google_sign_in,
)
from fanal.application.auth.ports import GoogleSignInServices
from fanal.application.auth.tokens import hash_token
from fanal.domain.oauth import DELETION_PROOF_LIFETIME, SIGN_IN_LIFETIME
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.auth.google_fakes import (
    CAMILLE,
    JADE,
    SEAL_SECRET,
    FakeGoogle,
    google_services_of,
    query_of,
)

pytestmark = pytest.mark.anyio

REDIRECT_URI = "https://api.fanal.test/auth/google/callback"
"""Address of the API that Google sends the browser back to."""

PROFILE = "/profil"
"""Page that the proof starts from."""

CODE = "4/0AeaYSHB-code-of-google"
"""Code that Google gives once the user picked their account."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the authentication, without any account."""
    return FakeServices()


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen, at the address of her Google account."""
    return fakes.accounts.add_user(email=CAMILLE.email)


def start(services: GoogleSignInServices, *, user: FakeUser) -> GoogleSignInStart:
    """Start the proof of a user, as the button "Confirmer avec Google" does."""
    return begin_google_sign_in(
        persistent=False,
        return_path=PROFILE,
        redirect_uri=REDIRECT_URI,
        services=services,
        email=user.email,
        deleting_user_id=user.id,
    )


async def finish(
    *,
    google: FakeGoogle,
    fakes: FakeServices,
    started: GoogleSignInStart,
    with_cookie: bool = True,
    code: str | None = CODE,
    error: str | None = None,
) -> GoogleSignInOutcome:
    """Come back from Google with the state of the start, and the cookie unless it is gone."""
    callback = GoogleCallback(
        sealed=started.sealed if with_cookie else None,
        state=query_of(started.authorization_url)["state"],
        code=code,
        error=error,
        redirect_uri=REDIRECT_URI,
    )
    return await finish_google_sign_in(
        callback=callback,
        google=google_services_of(google=google, fakes=fakes),
        auth=fakes.services,
    )


def assert_nothing_happened(fakes: FakeServices) -> None:
    """Check that a refusal stored no proof and opened no session."""
    assert fakes.deletion_proofs.proofs == {}
    assert fakes.sessions.sessions == []


async def test_offers_the_account_to_delete_first(fakes: FakeServices, camille: FakeUser) -> None:
    started = start(google_services_of(google=FakeGoogle(), fakes=fakes), user=camille)

    query = query_of(started.authorization_url)
    pending = JwtSignInSeal(secret=SEAL_SECRET).unseal(started.sealed, now=START)
    assert query["login_hint"] == camille.email
    assert query["state"].startswith(DELETION_STATE_PREFIX)
    assert pending is not None
    assert pending.deleting_user_id == camille.id


async def test_stores_a_proof_and_opens_no_session(fakes: FakeServices, camille: FakeUser) -> None:
    google = FakeGoogle()
    started = start(google_services_of(google=google, fakes=fakes), user=camille)

    outcome = await finish(google=google, fakes=fakes, started=started)

    assert outcome.deletion_proof is not None
    assert outcome.is_for_deletion
    assert outcome.grant is None
    assert outcome.failure is None
    assert fakes.sessions.sessions == []
    assert fakes.deletion_proofs.proofs == {
        hash_token(outcome.deletion_proof): (camille.id, START + DELETION_PROOF_LIFETIME)
    }
    assert fakes.unit_of_work.commits == 1


async def test_keeps_the_last_proof_alone(fakes: FakeServices, camille: FakeUser) -> None:
    google = FakeGoogle()
    services = google_services_of(google=google, fakes=fakes)
    first = await finish(google=google, fakes=fakes, started=start(services, user=camille))
    last = await finish(google=google, fakes=fakes, started=start(services, user=camille))

    assert first.deletion_proof != last.deletion_proof
    assert last.deletion_proof is not None
    assert list(fakes.deletion_proofs.proofs) == [hash_token(last.deletion_proof)]


async def test_accepts_the_address_whatever_its_case(
    fakes: FakeServices, camille: FakeUser
) -> None:
    google = FakeGoogle(identity=replace(CAMILLE, email=CAMILLE.email.upper()))
    started = start(google_services_of(google=google, fakes=fakes), user=camille)

    outcome = await finish(google=google, fakes=fakes, started=started)

    assert outcome.deletion_proof is not None


@pytest.mark.parametrize("has_account", [True, False])
async def test_refuses_another_google_account(
    fakes: FakeServices, camille: FakeUser, has_account: bool
) -> None:
    if has_account:
        fakes.accounts.add_user(email=JADE.email)
    google = FakeGoogle(identity=JADE)
    started = start(google_services_of(google=google, fakes=fakes), user=camille)

    outcome = await finish(google=google, fakes=fakes, started=started)

    assert outcome.failure == GoogleSignInFailure.OTHER_ACCOUNT
    assert outcome.is_for_deletion
    assert outcome.sign_up is None
    assert_nothing_happened(fakes)


async def test_compares_with_the_address_that_the_account_has_now(
    fakes: FakeServices, camille: FakeUser
) -> None:
    google = FakeGoogle()
    started = start(google_services_of(google=google, fakes=fakes), user=camille)
    camille.email = "camille@lumen.fr"

    outcome = await finish(google=google, fakes=fakes, started=started)

    assert outcome.failure == GoogleSignInFailure.OTHER_ACCOUNT
    assert_nothing_happened(fakes)


async def test_refuses_an_account_deleted_meanwhile(fakes: FakeServices) -> None:
    google = FakeGoogle()
    started = begin_google_sign_in(
        persistent=False,
        return_path=PROFILE,
        redirect_uri=REDIRECT_URI,
        services=google_services_of(google=google, fakes=fakes),
        email=CAMILLE.email,
        deleting_user_id=uuid.UUID(int=1),
    )

    outcome = await finish(google=google, fakes=fakes, started=started)

    assert outcome.failure == GoogleSignInFailure.OTHER_ACCOUNT
    assert_nothing_happened(fakes)


@pytest.mark.parametrize(
    ("error", "failure"),
    [
        ("access_denied", GoogleSignInFailure.REFUSED),
        ("server_error", GoogleSignInFailure.FAILED),
    ],
)
async def test_tells_the_refusal_of_the_user_from_a_failure(
    fakes: FakeServices, camille: FakeUser, error: str, failure: GoogleSignInFailure
) -> None:
    google = FakeGoogle()
    started = start(google_services_of(google=google, fakes=fakes), user=camille)

    outcome = await finish(google=google, fakes=fakes, started=started, code=None, error=error)

    assert outcome.failure == failure
    assert outcome.is_for_deletion
    assert_nothing_happened(fakes)


@pytest.mark.parametrize(
    "google",
    [
        FakeGoogle(error="The code is refused."),
        FakeGoogle(identity=replace(CAMILLE, email_verified=False)),
    ],
    ids=["refused-code", "unverified-address"],
)
async def test_fails_without_a_verified_address(
    fakes: FakeServices, camille: FakeUser, google: FakeGoogle
) -> None:
    started = start(google_services_of(google=google, fakes=fakes), user=camille)

    outcome = await finish(google=google, fakes=fakes, started=started)

    assert outcome.failure == GoogleSignInFailure.FAILED
    assert outcome.is_for_deletion
    assert_nothing_happened(fakes)


async def test_knows_a_proof_that_comes_back_without_its_cookie(
    fakes: FakeServices, camille: FakeUser
) -> None:
    google = FakeGoogle()
    started = start(google_services_of(google=google, fakes=fakes), user=camille)

    outcome = await finish(google=google, fakes=fakes, started=started, with_cookie=False)

    assert outcome.failure == GoogleSignInFailure.EXPIRED
    assert outcome.is_for_deletion
    assert_nothing_happened(fakes)


async def test_refuses_a_proof_that_comes_back_too_late(
    fakes: FakeServices, camille: FakeUser
) -> None:
    google = FakeGoogle()
    started = start(google_services_of(google=google, fakes=fakes), user=camille)
    fakes.clock.advance(SIGN_IN_LIFETIME + timedelta(seconds=1))

    outcome = await finish(google=google, fakes=fakes, started=started)

    assert outcome.failure == GoogleSignInFailure.EXPIRED
    assert outcome.is_for_deletion
    assert_nothing_happened(fakes)


async def test_refuses_the_state_of_a_proof_with_the_cookie_of_a_sign_in(
    fakes: FakeServices, camille: FakeUser
) -> None:
    google = FakeGoogle()
    services = google_services_of(google=google, fakes=fakes)
    sign_in = begin_google_sign_in(
        persistent=False, return_path="/", redirect_uri=REDIRECT_URI, services=services
    )
    proof = start(services, user=camille)
    mixed = GoogleSignInStart(authorization_url=proof.authorization_url, sealed=sign_in.sealed)

    outcome = await finish(google=google, fakes=fakes, started=mixed)

    assert outcome.failure == GoogleSignInFailure.EXPIRED
    assert not outcome.is_for_deletion
    assert_nothing_happened(fakes)
