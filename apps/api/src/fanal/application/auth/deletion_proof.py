"""Proof with Google that a user is who they are, before they delete their account.

A user without a password proves it with Google, as the sign-in does: the same page of Google, the
same callback, but the end opens no session. It stores a proof for the user who started it, whose
token goes in a cookie of their browser. The deletion takes that proof, once.
"""

import uuid
from datetime import datetime

from fanal.application.auth.ports import AuthServices
from fanal.application.auth.tokens import draw_token, hash_token
from fanal.domain.oauth import DELETION_PROOF_LIFETIME


async def store_deletion_proof(
    *, user_id: uuid.UUID, verified_email: str, auth: AuthServices, now: datetime
) -> str | None:
    """Store the proof of the user when Google verified the address of their account, and return
    its token, or return none for any other address, which proves nothing.

    The address is the one of the account now, not the one of the start: the user may have
    changed it meanwhile. An account that no longer exists has nothing to prove either.

    Args:
        user_id: User who started the proof.
        verified_email: Address that Google verified, normalized.
        auth: Where the accounts and the proofs are.
        now: Time of the proof, which expires five minutes later.
    """
    user = await auth.accounts.find_user_by_id(user_id)
    if user is None or user.email != verified_email:
        return None
    token = draw_token()
    await auth.deletion_proofs.replace(
        user_id=user_id, token_hash=hash_token(token), expires_at=now + DELETION_PROOF_LIFETIME
    )
    await auth.unit_of_work.commit()
    return token
