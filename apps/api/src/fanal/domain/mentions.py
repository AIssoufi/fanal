"""Accounts that a post may mention, and their search by name or handle."""

import unicodedata
from collections.abc import Iterable
from dataclasses import dataclass

from fanal.domain.social_accounts import Network


@dataclass(frozen=True)
class MentionableAccount:
    """An account of a network that the text of a post may mention."""

    name: str
    """Name that the network shows, such as « Ville de Lyon »."""
    handle: str
    """Handle with its `@`, which the text holds: `@villedelyon`."""
    network: Network
    """Network of the account."""


def fold(text: str) -> str:
    """Return a text without its accents and its case, to compare it with a search.

    Example:
        `fold("Élodie Garnier")` gives `"elodie garnier"`.
    """
    decomposed = unicodedata.normalize("NFKD", text)
    letters = "".join(char for char in decomposed if not unicodedata.combining(char))
    return letters.casefold()


def matches(account: MentionableAccount, query: str) -> bool:
    """Tell whether an account answers a search: its name or its handle holds the query, whatever
    their case and accents. A blank query matches every account.

    Example:
        `matches(villedelyon, "LYON")` and `matches(villedelyon, "@ville")` are true.
    """
    wanted = fold(query.strip())
    return wanted in fold(f"{account.name} {account.handle}")


def search_accounts(
    accounts: Iterable[MentionableAccount], *, query: str, limit: int
) -> list[MentionableAccount]:
    """Return the first `limit` accounts that answer the query, in their order."""
    found = [account for account in accounts if matches(account, query)]
    return found[:limit]
