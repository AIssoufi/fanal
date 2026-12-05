"""Figures of the Simulator: credible numbers of readers, stable for one post on one day.

Each network reaches its own audience on the first day of a post, which halves every two days,
and its readers interact at their own rate, as the Stats mockup shares them out. A hash of the id
of the post, and of the day, moves both a little, so that two posts differ while the same post
always gives the same figures.
"""

import hashlib
from collections.abc import Mapping

from fanal.domain.social_accounts import Network
from fanal.domain.stats import DailyFigures

FIRST_DAY_IMPRESSIONS: Mapping[Network, int] = {
    Network.FACEBOOK: 440,
    Network.LINKEDIN: 480,
    Network.YOUTUBE: 920,
    Network.TIKTOK: 370,
    Network.X: 215,
}
"""Impressions of a post on its first day, on each network, before the draws."""

INTERACTION_RATES: Mapping[Network, float] = {
    Network.FACEBOOK: 0.039,
    Network.LINKEDIN: 0.052,
    Network.YOUTUBE: 0.033,
    Network.TIKTOK: 0.066,
    Network.X: 0.031,
}
"""Share of the impressions that become interactions, on each network, before the draws."""

HALF_LIFE_DAYS = 2
"""Days after which a post reaches half as many readers."""

POST_SPREAD = (0.7, 1.3)
"""Range of the factor that sets the reach of a post against the others."""

DAY_SPREAD = (0.85, 1.15)
"""Range of the factor that moves the impressions of one day."""

RATE_SPREAD = (0.8, 1.2)
"""Range of the factor that sets the interaction rate of a post."""

DRAW_DIGITS = 8
"""Hexadecimal digits of the hash that make a draw."""

DRAW_SCALE = 1 << (4 * DRAW_DIGITS)
"""Number of values that these digits write, which brings a draw between 0 and 1."""


def draw(key: str, spread: tuple[float, float]) -> float:
    """Return a number of the range, always the same for the same key.

    Example:
        `draw("demo-1:rate", (0.8, 1.2))` gives the same factor at each call.
    """
    digest = hashlib.sha256(key.encode()).hexdigest()[:DRAW_DIGITS]
    share = int(digest, 16) / DRAW_SCALE
    low, high = spread
    return low + share * (high - low)


def simulated_figures(*, external_id: str, network: Network, age_days: int) -> DailyFigures:
    """Return the figures of a post on the day `age_days` after its publication: none before
    it, then fewer and fewer readers.

    Example:
        A Facebook post reaches about 440 readers on its first day, and 17 of them interact.
    """
    if age_days < 0:
        return DailyFigures(impressions=0, interactions=0)
    decay = 0.5 ** (age_days / HALF_LIFE_DAYS)
    reach = FIRST_DAY_IMPRESSIONS[network] * draw(external_id, POST_SPREAD)
    impressions = round(reach * decay * draw(f"{external_id}:{age_days}", DAY_SPREAD))
    rate = INTERACTION_RATES[network] * draw(f"{external_id}:rate", RATE_SPREAD)
    return DailyFigures(impressions=impressions, interactions=round(impressions * rate))
