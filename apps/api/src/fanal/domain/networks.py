"""Rules of the texts on each social network: how many characters a post may hold there."""

import re
from collections.abc import Mapping
from types import MappingProxyType

from fanal.domain.social_accounts import Network

TEXT_LIMITS: Mapping[Network, int] = MappingProxyType(
    {
        Network.FACEBOOK: 63_206,
        Network.LINKEDIN: 3_000,
        Network.YOUTUBE: 5_000,
        Network.TIKTOK: 2_200,
        Network.X: 280,
    }
)
"""Most characters of a text on each network, as the Main mockup counts them."""

X_LINK_LENGTH = 23
"""Characters that X counts for a link, whatever its length."""

LINK_PATTERN = re.compile(r"https?://\S+", re.IGNORECASE)
"""Links of a text that X counts as `X_LINK_LENGTH` characters: those written with their
scheme, up to the next blank."""


def count_characters(*, text: str, network: Network) -> int:
    """Return the characters that a network counts in a text.

    Each Unicode code point counts one, as the Main mockup counts them; on X, each link counts
    `X_LINK_LENGTH`, whatever its length.

    Example:
        `count_characters(text="Voir https://maisonlumen.fr/suspensions", network=Network.X)`
        gives 28: 5 characters, then 23 for the link.
    """
    if network is not Network.X:
        return len(text)
    links = LINK_PATTERN.findall(text)
    return len(LINK_PATTERN.sub("", text)) + X_LINK_LENGTH * len(links)


def excess_characters(*, text: str, network: Network) -> int:
    """Return the characters of a text beyond the limit of a network; 0 when it fits."""
    return max(count_characters(text=text, network=network) - TEXT_LIMITS[network], 0)
