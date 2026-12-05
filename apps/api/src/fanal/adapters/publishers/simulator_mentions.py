"""Directory of the Simulator: fictitious accounts that the posts of the demo may mention."""

from collections.abc import Sequence

from fanal.domain.mentions import MentionableAccount, search_accounts
from fanal.domain.social_accounts import Network

SIMULATOR_DIRECTORY: Sequence[MentionableAccount] = (
    MentionableAccount(name="Atelier des Verriers", handle="@atelierverriers", network=Network.X),
    MentionableAccount(name="Ville de Lyon", handle="@villedelyon", network=Network.X),
    MentionableAccount(
        name="Salon Maison & Objet", handle="@maisonobjet", network=Network.LINKEDIN
    ),
    MentionableAccount(name="Paul Garnier", handle="@paulgarnier", network=Network.LINKEDIN),
)
"""Accounts of the directory, those of the Main mockup, in its order."""


class SimulatorMentionDirectory:
    """Searches the accounts to mention in the directory of the Simulator, without any network."""

    def __init__(self, accounts: Sequence[MentionableAccount] = SIMULATOR_DIRECTORY) -> None:
        """Set the accounts of the directory, those of the Main mockup by default."""
        self._accounts = accounts

    async def search(self, *, query: str, limit: int) -> list[MentionableAccount]:
        """Return the first `limit` accounts whose name or handle holds the query."""
        return search_accounts(self._accounts, query=query, limit=limit)
