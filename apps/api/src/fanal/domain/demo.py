"""The shared account of the demo: a visitor tries Fanal on the Maison Lumen workspace without
an account of their own, as "Visiteur Démo", an editor whose posts need no review.

Every visitor signs in to the same account, so nobody may change what would lock the others
out, or make Fanal write to a real address, whatever the role of the account: its address, its
password, the team and the connected networks (`DemoLock`).
"""

from enum import StrEnum

from fanal.domain.users import normalize_email

DEMO_VISITOR_EMAIL = "demo@maisonlumen.fr"
"""Address of the shared account of the demo, a member of the Maison Lumen workspace."""

DEMO_VISITOR_NAME = "Visiteur Démo"
"""Name of the shared account, chosen by Adam on 5 December 2026."""

DEMO_EMAIL_DOMAIN = "maisonlumen.fr"
"""Domain of the addresses of the demo, which the demo owns and nobody reads: Fanal sends
them no e-mail (docs/demo.md, "No real delivery")."""

EMAIL_DOMAIN_SEPARATOR = "@"
"""Character between the mailbox and the domain of an address."""


class DemoLock(StrEnum):
    """What the shared account of the demo may not do, each with the sentence that refuses it: the
    text of the designer (#268), in French, since the web app shows it as it is."""

    MEMBER_CHANGE = (
        "Compte de démonstration partagé\u00a0: les rôles ne se changent pas. Rien n’est changé."
    )
    """Changing the role of a member, or whether their posts go through a review."""
    INVITATION = (
        "Compte de démonstration partagé\u00a0: personne ne peut être invité. Rien n’est envoyé."
    )
    """Inviting an address, which would receive an e-mail."""
    NETWORKS = (
        "Compte de démonstration partagé\u00a0: les réseaux connectés ne se changent pas. "
        "Rien n’est changé."
    )
    """Connecting, reconnecting, setting up or disconnecting a social account."""
    PASSWORD = (
        "Compte de démonstration partagé\u00a0: le mot de passe ne se change pas. "  # noqa: S105 (a sentence)
        "Rien n’est changé."
    )
    """Changing its password."""
    EMAIL = "Compte de démonstration partagé\u00a0: l’adresse ne se change pas. Rien n’est changé."
    """Changing its address."""
    DELETION = "Compte de démonstration partagé\u00a0: il ne se supprime pas. Rien n’est supprimé."
    """Deleting it (#263)."""


def is_demo_visitor(email: str) -> bool:
    """Tell whether an address is the one of the shared account of the demo, in any case."""
    return normalize_email(email) == DEMO_VISITOR_EMAIL


def is_demo_address(email: str) -> bool:
    """Tell whether an address belongs to the demo, such as `camille@maisonlumen.fr`, in any
    case. An address without a domain belongs to nobody, so not to the demo."""
    _mailbox, separator, domain = normalize_email(email).rpartition(EMAIL_DOMAIN_SEPARATOR)
    has_domain = bool(separator)
    return has_domain and domain == DEMO_EMAIL_DOMAIN
