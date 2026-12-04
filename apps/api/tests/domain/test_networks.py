"""Tests of the limits of the texts on each social network."""

import pytest

from fanal.domain.networks import (
    TEXT_LIMITS,
    X_LINK_LENGTH,
    count_characters,
    excess_characters,
)
from fanal.domain.posts import BODY_MAX_LENGTH
from fanal.domain.social_accounts import Network

LINK = "https://maisonlumen.fr/suspensions/opaline-en-verre-souffle"
"""A link longer than the 23 characters that X counts for it."""


def test_every_network_has_the_limit_of_the_main_mockup() -> None:
    assert dict(TEXT_LIMITS) == {
        Network.FACEBOOK: 63_206,
        Network.LINKEDIN: 3_000,
        Network.YOUTUBE: 5_000,
        Network.TIKTOK: 2_200,
        Network.X: 280,
    }


def test_the_longest_text_of_a_post_fits_the_most_generous_network() -> None:
    assert max(TEXT_LIMITS.values()) == BODY_MAX_LENGTH


@pytest.mark.parametrize("network", list(Network))
@pytest.mark.parametrize(
    ("text", "count"),
    [
        ("", 0),
        ("Bonjour", 7),
        ("Été à l’atelier", 15),
        ("Allumées ✨", 10),
        ("🕯️", 2),
        ("Ligne 1\nLigne 2", 15),
    ],
)
def test_counts_each_code_point_once(network: Network, text: str, count: int) -> None:
    assert count_characters(text=text, network=network) == count


@pytest.mark.parametrize(
    ("text", "count"),
    [
        (LINK, X_LINK_LENGTH),
        (f"Voir {LINK}", 5 + X_LINK_LENGTH),
        (f"{LINK} et {LINK}", X_LINK_LENGTH + 4 + X_LINK_LENGTH),
        ("http://a.fr", X_LINK_LENGTH),
        ("HTTPS://MAISONLUMEN.FR", X_LINK_LENGTH),
        ("maisonlumen.fr", 14),
        ("https:// sans adresse", 21),
    ],
)
def test_counts_each_link_as_23_characters_on_x(text: str, count: int) -> None:
    assert count_characters(text=text, network=Network.X) == count


@pytest.mark.parametrize("network", [network for network in Network if network is not Network.X])
def test_counts_a_link_in_full_on_the_other_networks(network: Network) -> None:
    assert count_characters(text=LINK, network=network) == len(LINK)


@pytest.mark.parametrize("network", list(Network))
def test_a_text_at_the_limit_fits(network: Network) -> None:
    text = "a" * TEXT_LIMITS[network]

    assert excess_characters(text=text, network=network) == 0


@pytest.mark.parametrize("network", list(Network))
def test_tells_the_characters_beyond_the_limit(network: Network) -> None:
    text = "a" * (TEXT_LIMITS[network] + 3)

    assert excess_characters(text=text, network=network) == 3


def test_a_long_link_fits_on_x_once_counted_as_23() -> None:
    text = "a" * (TEXT_LIMITS[Network.X] - X_LINK_LENGTH) + LINK

    assert excess_characters(text=text, network=Network.X) == 0
    assert excess_characters(text=text + "!", network=Network.X) == 0
    assert excess_characters(text=text + " !", network=Network.X) == 2
