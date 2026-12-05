"""The shared account of the demo: a visitor tries Fanal on the Maison Lumen workspace without
an account of their own, as "Visiteur Démo", an editor whose posts need no review.

Every visitor signs in to the same account, so nobody may change what would lock the others
out: its address and its password.
"""

from fanal.domain.users import normalize_email

DEMO_VISITOR_EMAIL = "demo@maisonlumen.fr"
"""Address of the shared account of the demo, a member of the Maison Lumen workspace."""

DEMO_VISITOR_NAME = "Visiteur Démo"
"""Name of the shared account, chosen by Adam on 5 December 2026."""


def is_demo_visitor(email: str) -> bool:
    """Tell whether an address is the one of the shared account of the demo, in any case."""
    return normalize_email(email) == DEMO_VISITOR_EMAIL
