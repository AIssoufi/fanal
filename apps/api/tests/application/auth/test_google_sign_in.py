"""Tests of the sign-in with Google, on in-memory doubles and a Google of the tests: the start,
then each end, with a session or the reason why none opened."""

from dataclasses import replace
from datetime import timedelta

import pytest

from fanal.adapters.security.sign_in_seal import JwtSignInSeal, JwtSignUpSeal
from fanal.application.auth.attempts import hash_attempt_key
from fanal.application.auth.google_sign_in import (
    GoogleCallback,
    GoogleSignInFailure,
    GoogleSignInOutcome,
    GoogleSignInStart,
    begin_google_sign_in,
    finish_google_sign_in,
)
from fanal.application.auth.ports import (
    GoogleIdentity,
    GoogleSignInServices,
    PendingGoogleSignIn,
    PendingGoogleSignUp,
)
from fanal.domain.attempts import AttemptKind
from fanal.domain.demo import DEMO_VISITOR_EMAIL
from fanal.domain.oauth import SIGN_IN_LIFETIME, SIGN_UP_LIFETIME, code_challenge_of
from fanal.domain.users import NAME_MAX_LENGTH
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.auth.google_fakes import (
    CAMILLE,
    GOOGLE_PAGE,
    JADE,
    SEAL_SECRET,
    FakeGoogle,
    google_services_of,
    query_of,
)

pytestmark = pytest.mark.anyio

REDIRECT_URI = "https://api.fanal.test/auth/google/callback"
"""Address of the API that Google sends the browser back to."""

RETURN_PATH = "/calendrier?vue=semaine"
"""Page that the user asked for before signing in."""

CODE = "4/0AeaYSHB-code-of-google"
"""Code that Google gives once the user picked their account."""

IP = "203.0.113.7"
"""IP address of the visitor of the tests (documentation range)."""


@pytest.fixture
def fakes() -> FakeServices:
    """Doubles of the authentication, without any account."""
    return FakeServices()


@pytest.fixture
def camille(fakes: FakeServices) -> FakeUser:
    """Camille Roux, admin of Maison Lumen, at the address of her Google account."""
    return fakes.accounts.add_user(email=CAMILLE.email)


@pytest.fixture
def google() -> FakeGoogle:
    """Google of the tests, which gives the identity of Camille for any code."""
    return FakeGoogle()


@pytest.fixture
def services(google: FakeGoogle, fakes: FakeServices) -> GoogleSignInServices:
    """Services of the sign-in with Google, on the doubles."""
    return google_services_of(google=google, fakes=fakes)


def start(
    services: GoogleSignInServices,
    *,
    persistent: bool = False,
    return_path: str = RETURN_PATH,
    email: str | None = None,
) -> GoogleSignInStart:
    """Start a sign-in, as "Continuer avec Google" does, or as the session expired dialog does
    for the account of `email`."""
    return begin_google_sign_in(
        persistent=persistent,
        return_path=return_path,
        redirect_uri=REDIRECT_URI,
        services=services,
        email=email,
    )


def pending_of(started: GoogleSignInStart) -> PendingGoogleSignIn:
    """Return the pending sign-in that a start sealed for the cookie."""
    pending = JwtSignInSeal(secret=SEAL_SECRET).unseal(started.sealed, now=START)
    assert pending is not None
    return pending


async def finish(
    *,
    services: GoogleSignInServices,
    fakes: FakeServices,
    started: GoogleSignInStart | None,
    state: str | None = None,
    code: str | None = CODE,
    error: str | None = None,
) -> GoogleSignInOutcome:
    """End a sign-in as Google sends the browser back: with the cookie of `started`, its state
    unless another is given, and a code."""
    sealed = None if started is None else started.sealed
    sent_state = state if state is not None or started is None else pending_of(started).state
    callback = GoogleCallback(
        sealed=sealed, state=sent_state, code=code, error=error, redirect_uri=REDIRECT_URI
    )
    return await finish_google_sign_in(callback=callback, google=services, auth=fakes.services)


def test_sends_the_browser_to_google_with_a_state_a_nonce_and_a_challenge(
    services: GoogleSignInServices,
) -> None:
    started = start(services, persistent=True)

    pending = pending_of(started)
    query = query_of(started.authorization_url)
    assert started.authorization_url.startswith(f"{GOOGLE_PAGE}?")
    assert query["state"] == pending.state
    assert query["nonce"] == pending.nonce
    assert query["code_challenge"] == code_challenge_of(pending.code_verifier)
    assert query["redirect_uri"] == REDIRECT_URI
    assert pending.persistent
    assert pending.return_path == RETURN_PATH
    assert pending.expires_at == START + SIGN_IN_LIFETIME
    assert pending.email is None
    assert "login_hint" not in query


def test_offers_the_account_that_signs_in_again_first(services: GoogleSignInServices) -> None:
    started = start(services, email="  Camille@MaisonLumen.FR ")

    assert pending_of(started).email == CAMILLE.email
    assert query_of(started.authorization_url)["login_hint"] == CAMILLE.email


def test_draws_new_values_at_each_start(services: GoogleSignInServices) -> None:
    first = pending_of(start(services))
    second = pending_of(start(services))

    assert first.state != second.state
    assert first.nonce != second.nonce
    assert first.code_verifier != second.code_verifier
    assert len({first.state, first.nonce, first.code_verifier}) == 3


def test_keeps_the_verifier_out_of_the_address_of_google(services: GoogleSignInServices) -> None:
    started = start(services)

    assert pending_of(started).code_verifier not in started.authorization_url


async def test_signs_in_the_account_of_the_verified_address(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    started = start(services)

    outcome = await finish(services=services, fakes=fakes, started=started)

    assert outcome.failure is None
    assert outcome.return_path == RETURN_PATH
    assert outcome.grant is not None
    assert outcome.grant.identity.user_id == camille.id
    assert outcome.grant.identity.workspace_name == "Maison Lumen"
    assert not outcome.grant.persistent
    [session] = fakes.sessions.valid()
    assert session.user_id == camille.id
    assert not session.persistent
    assert fakes.unit_of_work.commits == 1
    [exchange] = google.exchanges
    pending = pending_of(started)
    assert exchange.code == CODE
    assert exchange.code_verifier == pending.code_verifier
    assert exchange.nonce == pending.nonce
    assert exchange.redirect_uri == REDIRECT_URI
    assert exchange.now == START


async def test_keeps_the_choice_to_stay_signed_in(
    services: GoogleSignInServices, fakes: FakeServices, camille: FakeUser
) -> None:
    started = start(services, persistent=True)

    outcome = await finish(services=services, fakes=fakes, started=started)

    assert outcome.grant is not None
    assert outcome.grant.persistent
    [session] = fakes.sessions.valid()
    assert session.persistent


async def test_finds_the_account_whatever_the_case_of_the_address(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    google.identity = GoogleIdentity(
        subject=CAMILLE.subject, email="  Camille@MaisonLumen.FR ", email_verified=True
    )

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome.grant is not None
    assert outcome.grant.identity.user_id == camille.id


async def test_forgets_the_failed_sign_ins_of_the_address_only(
    services: GoogleSignInServices, fakes: FakeServices, camille: FakeUser
) -> None:
    by_email = hash_attempt_key(camille.email)
    by_ip = hash_attempt_key(IP)
    await fakes.attempts.record(
        kind=AttemptKind.LOGIN_FAILURE_BY_EMAIL, key_hash=by_email, now=START
    )
    await fakes.attempts.record(kind=AttemptKind.LOGIN_FAILURE_BY_IP, key_hash=by_ip, now=START)

    await finish(services=services, fakes=fakes, started=start(services))

    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_EMAIL) == 0
    assert fakes.attempts.count(AttemptKind.LOGIN_FAILURE_BY_IP) == 1


async def test_refuses_a_browser_without_the_cookie_of_the_start(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    started = start(services)

    outcome = await finish(
        services=services, fakes=fakes, started=None, state=pending_of(started).state
    )

    assert outcome == GoogleSignInOutcome(return_path=None, failure=GoogleSignInFailure.EXPIRED)
    assert google.exchanges == []
    assert fakes.sessions.valid() == []


@pytest.mark.parametrize("state", ["state-of-another-browser", ""])
async def test_refuses_the_state_of_another_sign_in(
    services: GoogleSignInServices,
    fakes: FakeServices,
    google: FakeGoogle,
    camille: FakeUser,
    state: str,
) -> None:
    outcome = await finish(services=services, fakes=fakes, started=start(services), state=state)

    assert outcome.failure == GoogleSignInFailure.EXPIRED
    assert outcome.return_path == RETURN_PATH
    assert google.exchanges == []


async def test_refuses_an_answer_without_a_state(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    callback = GoogleCallback(
        sealed=start(services).sealed,
        state=None,
        code=CODE,
        error=None,
        redirect_uri=REDIRECT_URI,
    )

    outcome = await finish_google_sign_in(callback=callback, google=services, auth=fakes.services)

    assert outcome.failure == GoogleSignInFailure.EXPIRED
    assert google.exchanges == []


@pytest.mark.parametrize("secret", ["another-secret-of-another-api-0123456789", SEAL_SECRET])
async def test_refuses_a_cookie_sealed_elsewhere_or_changed(
    services: GoogleSignInServices,
    fakes: FakeServices,
    google: FakeGoogle,
    camille: FakeUser,
    secret: str,
) -> None:
    pending = pending_of(start(services))
    sealed = JwtSignInSeal(secret=secret).seal(pending)
    changed = sealed if secret != SEAL_SECRET else f"{sealed[:-2]}xx"
    callback = GoogleCallback(
        sealed=changed, state=pending.state, code=CODE, error=None, redirect_uri=REDIRECT_URI
    )

    outcome = await finish_google_sign_in(callback=callback, google=services, auth=fakes.services)

    assert outcome.failure == GoogleSignInFailure.EXPIRED
    assert google.exchanges == []


async def test_refuses_a_sign_in_that_comes_back_too_late(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    started = start(services)
    state = pending_of(started).state
    fakes.clock.advance(SIGN_IN_LIFETIME)

    outcome = await finish(services=services, fakes=fakes, started=started, state=state)

    assert outcome.failure == GoogleSignInFailure.EXPIRED
    assert google.exchanges == []


async def test_accepts_a_sign_in_just_in_time(
    services: GoogleSignInServices, fakes: FakeServices, camille: FakeUser
) -> None:
    started = start(services)
    state = pending_of(started).state
    fakes.clock.advance(SIGN_IN_LIFETIME - timedelta(seconds=1))

    outcome = await finish(services=services, fakes=fakes, started=started, state=state)

    assert outcome.grant is not None


async def test_tells_that_the_user_refused(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    outcome = await finish(
        services=services, fakes=fakes, started=start(services), code=None, error="access_denied"
    )

    assert outcome == GoogleSignInOutcome(
        return_path=RETURN_PATH, failure=GoogleSignInFailure.REFUSED
    )
    assert google.exchanges == []


@pytest.mark.parametrize(
    ("code", "error"),
    [(None, "server_error"), (CODE, "temporarily_unavailable"), (None, None), ("", None)],
)
async def test_fails_on_another_error_or_without_a_code(
    services: GoogleSignInServices,
    fakes: FakeServices,
    google: FakeGoogle,
    camille: FakeUser,
    code: str | None,
    error: str | None,
) -> None:
    outcome = await finish(
        services=services, fakes=fakes, started=start(services), code=code, error=error
    )

    assert outcome.failure == GoogleSignInFailure.FAILED
    assert google.exchanges == []


async def test_fails_when_google_refuses_the_code(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    google.error = "Google refused the code: invalid_grant."

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome.failure == GoogleSignInFailure.FAILED
    assert outcome.return_path == RETURN_PATH
    assert fakes.sessions.valid() == []
    assert fakes.unit_of_work.commits == 0


async def test_fails_on_an_address_that_google_did_not_verify(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle, camille: FakeUser
) -> None:
    google.identity = GoogleIdentity(
        subject=CAMILLE.subject, email=CAMILLE.email, email_verified=False
    )

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome.failure == GoogleSignInFailure.FAILED
    assert fakes.sessions.valid() == []


def sign_up_of(outcome: GoogleSignInOutcome) -> PendingGoogleSignUp:
    """Return the address that an end sealed for the step of the sign-up."""
    assert outcome.sign_up is not None
    pending = JwtSignUpSeal(secret=SEAL_SECRET).unseal(outcome.sign_up, now=START)
    assert pending is not None
    return pending


async def test_hands_an_address_without_an_account_to_the_sign_up(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle
) -> None:
    fakes.accounts.add_user(email="lea@maisonlumen.fr")
    google.identity = JADE

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome.failure is None
    assert outcome.grant is None
    assert outcome.return_path == RETURN_PATH
    assert sign_up_of(outcome) == PendingGoogleSignUp(
        email=JADE.email,
        name="Jade Morel",
        persistent=False,
        expires_at=START + SIGN_UP_LIFETIME,
    )
    assert fakes.sessions.valid() == []
    assert len(fakes.accounts.users) == 1
    assert fakes.unit_of_work.commits == 0


async def test_hands_the_choice_to_stay_signed_in_to_the_sign_up(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle
) -> None:
    google.identity = JADE

    outcome = await finish(services=services, fakes=fakes, started=start(services, persistent=True))

    assert sign_up_of(outcome).persistent


async def test_hands_the_address_in_lowercase_to_the_sign_up(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle
) -> None:
    google.identity = replace(JADE, email="  Jade.Morel@Gmail.com ")

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert sign_up_of(outcome).email == "jade.morel@gmail.com"


@pytest.mark.parametrize(
    ("given", "kept"),
    [
        ("  Jade Morel  ", "Jade Morel"),
        ("J", "J"),
        ("J" * NAME_MAX_LENGTH, "J" * NAME_MAX_LENGTH),
        ("J" * (NAME_MAX_LENGTH + 1), None),
        ("   ", None),
        ("", None),
        (None, None),
    ],
)
async def test_hands_the_name_of_google_only_when_it_follows_the_rules(
    services: GoogleSignInServices,
    fakes: FakeServices,
    google: FakeGoogle,
    given: str | None,
    kept: str | None,
) -> None:
    google.identity = replace(JADE, name=given)

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert sign_up_of(outcome).name == kept


async def test_never_hands_an_address_that_google_did_not_verify_to_the_sign_up(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle
) -> None:
    google.identity = replace(JADE, email_verified=False)

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome == GoogleSignInOutcome(
        return_path=RETURN_PATH, failure=GoogleSignInFailure.FAILED
    )


async def test_never_signs_in_the_shared_demo_account(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle
) -> None:
    fakes.accounts.add_demo_visitor()
    google.identity = GoogleIdentity(
        subject="104857600000000000002", email=DEMO_VISITOR_EMAIL, email_verified=True
    )

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome == GoogleSignInOutcome(
        return_path=RETURN_PATH, failure=GoogleSignInFailure.FAILED
    )
    assert fakes.sessions.valid() == []


async def test_refuses_an_account_without_a_workspace(
    services: GoogleSignInServices, fakes: FakeServices
) -> None:
    fakes.accounts.add_user(email=CAMILLE.email, workspace=None)

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome.failure == GoogleSignInFailure.NO_WORKSPACE
    assert fakes.sessions.valid() == []


async def test_signs_in_an_account_without_a_password(
    services: GoogleSignInServices, fakes: FakeServices
) -> None:
    user = fakes.accounts.add_user(email=CAMILLE.email, password_hash=None)

    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome.grant is not None
    assert outcome.grant.identity.user_id == user.id
    assert not outcome.grant.identity.has_password


async def test_tells_that_an_account_has_a_password(
    services: GoogleSignInServices, fakes: FakeServices, camille: FakeUser
) -> None:
    outcome = await finish(services=services, fakes=fakes, started=start(services))

    assert outcome.grant is not None
    assert outcome.grant.identity.has_password


async def test_signs_the_same_account_in_again(
    services: GoogleSignInServices, fakes: FakeServices, google: FakeGoogle
) -> None:
    user = fakes.accounts.add_user(email=CAMILLE.email, password_hash=None)
    google.identity = GoogleIdentity(
        subject=CAMILLE.subject, email="Camille@MaisonLumen.fr", email_verified=True
    )

    outcome = await finish(
        services=services, fakes=fakes, started=start(services, email=CAMILLE.email)
    )

    assert outcome.grant is not None
    assert outcome.grant.identity.user_id == user.id
    assert outcome.return_path == RETURN_PATH


@pytest.mark.parametrize(
    "identity",
    [
        JADE,
        GoogleIdentity(
            subject="104857600000000000009", email="nobody@gmail.com", email_verified=True
        ),
        GoogleIdentity(
            subject="104857600000000000002", email=DEMO_VISITOR_EMAIL, email_verified=True
        ),
    ],
    ids=["another-account", "no-account", "demo-account"],
)
async def test_fails_when_google_verifies_another_address_than_the_account(
    services: GoogleSignInServices,
    fakes: FakeServices,
    google: FakeGoogle,
    camille: FakeUser,
    identity: GoogleIdentity,
) -> None:
    fakes.accounts.add_user(email=JADE.email, password_hash=None)
    fakes.accounts.add_demo_visitor()
    google.identity = identity

    outcome = await finish(
        services=services, fakes=fakes, started=start(services, email=CAMILLE.email)
    )

    assert outcome == GoogleSignInOutcome(
        return_path=RETURN_PATH, failure=GoogleSignInFailure.FAILED
    )
    assert fakes.sessions.valid() == []
    assert fakes.unit_of_work.commits == 0
