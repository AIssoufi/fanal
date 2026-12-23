"""Sign-in with Google, with OpenID Connect: the start, which sends the browser to Google, and the
end, when Google sends it back with a code, which opens a session on the account of the address
that Google verified.

An address that Google verified without an account of Fanal opens no session: the end seals it
for the step of the sign-up (`google_sign_up.py`), which asks for what Google does not give, the
name of the workspace and the acceptance of the terms, then creates the account. Google gives no
more than the password reset already does, a link sent to the same address.

The same way to Google and back proves who a user is before they delete their account
(`deletion_proof.py`): its end stores a proof in place of opening a session.
"""

import hmac
import logging
import secrets
import uuid
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from fanal.application.auth.attempts import AttemptKey
from fanal.application.auth.deletion_proof import store_deletion_proof
from fanal.application.auth.ports import (
    AuthServices,
    GoogleIdentity,
    GoogleSignInError,
    GoogleSignInServices,
    PendingGoogleSignIn,
    PendingGoogleSignUp,
    SessionGrant,
)
from fanal.application.auth.sessions import open_session
from fanal.application.auth.tokens import draw_token
from fanal.domain.attempts import AttemptKind
from fanal.domain.demo import is_demo_visitor
from fanal.domain.oauth import (
    ACCESS_DENIED,
    SIGN_IN_LIFETIME,
    SIGN_UP_LIFETIME,
    VERIFIER_BYTES,
    code_challenge_of,
)
from fanal.domain.users import is_valid_name, normalize_email, normalize_name

logger = logging.getLogger(__name__)

DELETION_STATE_PREFIX = "suppression."
"""Start of the state of a proof before a deletion. When the browser comes back without its cookie,
it tells that the user left from their profile, not from the sign-in page. It chooses the page to
open and nothing else: anyone can write it."""


@dataclass(frozen=True)
class GoogleSignInStart:
    """Start of a sign-in with Google: where to send the browser, and what it keeps meanwhile."""

    authorization_url: str
    sealed: str
    """The pending sign-in, sealed for the cookie of the browser."""


class GoogleSignInFailure(StrEnum):
    """Why a sign-in with Google opened no session."""

    REFUSED = "refused"
    """The user closed the page of Google without picking an account."""
    EXPIRED = "expired"
    """The browser came back without the cookie of the start, with another state, or too late."""
    NO_WORKSPACE = "no-workspace"
    """The account belongs to no workspace."""
    FAILED = "failed"
    """Google sent another error, refused the code or could not be reached, its token was not
    valid, it did not verify the address, it verified another address than the account that
    signs in again, or the address is the one of the shared demo account."""
    OTHER_ACCOUNT = "other-account"
    """Google verified another address than the account to delete."""


@dataclass(frozen=True)
class GoogleCallback:
    """What the browser brings back from Google."""

    sealed: str | None
    """Value of the cookie of the start, or none when the browser does not send it."""
    state: str | None
    code: str | None
    error: str | None
    """Error of Google, such as `access_denied` when the user refused."""
    redirect_uri: str
    """Address of the API that Google sent the browser back to, which the code is tied to."""


@dataclass(frozen=True)
class GoogleSignInOutcome:
    """End of a sign-in with Google: the session it opened, the address to sign up, the proof
    before a deletion, or why it failed."""

    return_path: str | None
    """Page of the web app that the start asked for, or none when the browser came back
    without it."""
    grant: SessionGrant | None = None
    sign_up: str | None = None
    """Address that Google verified without an account, sealed for the cookie of the step of the
    sign-up."""
    deletion_proof: str | None = None
    """Token of the proof of a user who is about to delete their account, for its cookie."""
    failure: GoogleSignInFailure | None = None
    is_for_deletion: bool = False
    """Whether the browser comes back to prove who the user is before a deletion, whatever the
    end: it then goes to their profile, never to the sign-in page."""


def begin_google_sign_in(
    *,
    persistent: bool,
    return_path: str,
    redirect_uri: str,
    services: GoogleSignInServices,
    email: str | None = None,
    deleting_user_id: uuid.UUID | None = None,
) -> GoogleSignInStart:
    """Draw the state, the nonce and the PKCE verifier of a new sign-in, and return the address
    of Google with the pending sign-in sealed for the cookie of the browser.

    With `email`, the address of an account that signs in again, Google offers that account
    first, and the end opens a session only if Google verifies that address. With
    `deleting_user_id`, the end opens no session: it stores the proof of that user, who is about
    to delete their account. Nothing is stored here: the cookie alone carries the sign-in, so that
    only the browser that started it can end it.
    """
    verifier = secrets.token_urlsafe(VERIFIER_BYTES)
    expected_email = None if email is None else normalize_email(email)
    state_prefix = "" if deleting_user_id is None else DELETION_STATE_PREFIX
    pending = PendingGoogleSignIn(
        state=f"{state_prefix}{draw_token()}",
        nonce=draw_token(),
        code_verifier=verifier,
        persistent=persistent,
        return_path=return_path,
        expires_at=services.clock.now() + SIGN_IN_LIFETIME,
        email=expected_email,
        deleting_user_id=deleting_user_id,
    )
    url = services.google.authorization_url(
        redirect_uri=redirect_uri,
        state=pending.state,
        nonce=pending.nonce,
        code_challenge=code_challenge_of(verifier),
        login_hint=expected_email,
    )
    return GoogleSignInStart(authorization_url=url, sealed=services.seal.seal(pending))


def sign_up_name_of(name: str | None) -> str | None:
    """Return the name that Google gave, as the account would store it, or none when it gave none
    or one that breaks the rules of a name, blank or too long: the step of the sign-up then asks
    for it."""
    if name is None:
        return None
    normalized = normalize_name(name)
    return normalized if is_valid_name(normalized) else None


def is_same_state(pending: PendingGoogleSignIn, state: str | None) -> bool:
    """Tell whether Google sent back the state of the pending sign-in, in constant time."""
    return state is not None and hmac.compare_digest(pending.state, state)


def is_deletion_state(state: str | None) -> bool:
    """Tell whether the state that Google sent back is the one of a proof before a deletion."""
    return state is not None and state.startswith(DELETION_STATE_PREFIX)


def is_for_deletion(*, pending: PendingGoogleSignIn | None, state: str | None) -> bool:
    """Tell whether the browser left to prove who the user is before a deletion: its cookie knows,
    or else the state that Google sent back."""
    if pending is None:
        return is_deletion_state(state)
    return pending.deleting_user_id is not None


def is_expected_address(pending: PendingGoogleSignIn, email: str) -> bool:
    """Tell whether Google verified the address that the pending sign-in expects: any address
    when it expects none, or else that one, normalized."""
    return pending.email is None or pending.email == email


async def read_identity(
    *,
    callback: GoogleCallback,
    pending: PendingGoogleSignIn,
    google: GoogleSignInServices,
    now: datetime,
) -> GoogleIdentity | GoogleSignInFailure:
    """Exchange the code that the browser brings back, and return who Google says signed in, with
    an address that Google verified, or why there is no one."""
    if callback.error == ACCESS_DENIED:
        return GoogleSignInFailure.REFUSED
    if callback.error is not None or not callback.code:
        logger.warning("Google sent the browser back with the error %r.", callback.error)
        return GoogleSignInFailure.FAILED
    try:
        identity = await google.google.identity_of(
            code=callback.code,
            code_verifier=pending.code_verifier,
            redirect_uri=callback.redirect_uri,
            nonce=pending.nonce,
            now=now,
        )
    except GoogleSignInError as error:
        logger.warning("A sign-in with Google failed: %s", error)
        return GoogleSignInFailure.FAILED
    if not identity.email_verified:
        logger.warning("Google did not verify the address of an account that signed in.")
        return GoogleSignInFailure.FAILED
    return identity


async def finish_google_sign_in(
    *, callback: GoogleCallback, google: GoogleSignInServices, auth: AuthServices
) -> GoogleSignInOutcome:
    """Check what the browser brings back, exchange the code, then open a session on the account
    of the verified address, in its first workspace, as a sign-in with its password would.

    The session lasts as the user chose at the start. A success forgets the failed sign-ins of
    the address. The shared demo account, which belongs to no one, is never signed in this way.
    An address without an account opens no session: it comes back sealed for the step of the
    sign-up, with the name that Google gave and the choice to stay signed in. A user who is about
    to delete their account gets the token of their proof, and no session.
    """
    now = auth.clock.now()
    pending = None if callback.sealed is None else google.seal.unseal(callback.sealed, now=now)
    if pending is None or not is_same_state(pending, callback.state):
        return GoogleSignInOutcome(
            return_path=None if pending is None else pending.return_path,
            failure=GoogleSignInFailure.EXPIRED,
            is_for_deletion=is_for_deletion(pending=pending, state=callback.state),
        )

    def failure(reason: GoogleSignInFailure) -> GoogleSignInOutcome:
        return GoogleSignInOutcome(
            return_path=pending.return_path,
            failure=reason,
            is_for_deletion=pending.deleting_user_id is not None,
        )

    identity = await read_identity(callback=callback, pending=pending, google=google, now=now)
    if isinstance(identity, GoogleSignInFailure):
        return failure(identity)

    email = normalize_email(identity.email)
    if pending.deleting_user_id is not None:
        proof = await store_deletion_proof(
            user_id=pending.deleting_user_id, verified_email=email, auth=auth, now=now
        )
        if proof is None:
            return failure(GoogleSignInFailure.OTHER_ACCOUNT)
        return GoogleSignInOutcome(
            return_path=pending.return_path, deletion_proof=proof, is_for_deletion=True
        )
    if not is_expected_address(pending, email):
        logger.warning("Google verified another address than the account that signs in again.")
        return failure(GoogleSignInFailure.FAILED)
    if is_demo_visitor(email):
        logger.warning("Google verified the address of the shared demo account, never signed in.")
        return failure(GoogleSignInFailure.FAILED)
    user = await auth.accounts.find_user_by_email(email)
    if user is None:
        sign_up = PendingGoogleSignUp(
            email=email,
            name=sign_up_name_of(identity.name),
            persistent=pending.persistent,
            expires_at=now + SIGN_UP_LIFETIME,
        )
        return GoogleSignInOutcome(
            return_path=pending.return_path, sign_up=google.sign_up_seal.seal(sign_up)
        )
    session_identity = await auth.accounts.find_identity(user.id)
    if session_identity is None:
        return failure(GoogleSignInFailure.NO_WORKSPACE)
    key = AttemptKey(AttemptKind.LOGIN_FAILURE_BY_EMAIL, email)
    await auth.attempts.clear(kind=key.kind, key_hash=key.key_hash)
    grant = await open_session(
        services=auth, identity=session_identity, persistent=pending.persistent, now=now
    )
    await auth.unit_of_work.commit()
    return GoogleSignInOutcome(return_path=pending.return_path, grant=grant)
