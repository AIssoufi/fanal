"""Invitations to join a workspace: an admin invites an address by e-mail, with a role, and the
person accepts on the page that the link of the e-mail opens.

A link serves once and expires 7 days after it was sent, as the InviteMember mockup says. A new
invitation of the same address to the same workspace replaces the one still pending.
"""

from datetime import datetime, timedelta

INVITATION_LIFETIME = timedelta(days=7)
"""How long an invitation stays valid after it was sent, as the InviteMember mockup says."""


def is_invitation_open(
    *, expires_at: datetime, accepted_at: datetime | None, now: datetime
) -> bool:
    """Return whether an invitation may still be accepted: not yet accepted, and not expired."""
    is_accepted = accepted_at is not None
    return not is_accepted and now < expires_at
