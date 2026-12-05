"""Tests of the directory of the Simulator."""

import pytest

from fanal.adapters.publishers.simulator_mentions import (
    SIMULATOR_DIRECTORY,
    SimulatorMentionDirectory,
)
from fanal.domain.mentions import MentionableAccount
from fanal.domain.social_accounts import Network

pytestmark = pytest.mark.anyio


async def test_gives_the_accounts_of_the_main_mockup() -> None:
    accounts = await SimulatorMentionDirectory().search(query="", limit=10)

    assert [(account.name, account.handle, account.network) for account in accounts] == [
        ("Atelier des Verriers", "@atelierverriers", Network.X),
        ("Ville de Lyon", "@villedelyon", Network.X),
        ("Salon Maison & Objet", "@maisonobjet", Network.LINKEDIN),
        ("Paul Garnier", "@paulgarnier", Network.LINKEDIN),
    ]


async def test_searches_its_accounts_up_to_the_limit() -> None:
    directory = SimulatorMentionDirectory()

    assert await directory.search(query="maison", limit=10) == [SIMULATOR_DIRECTORY[2]]
    assert await directory.search(query="", limit=1) == [SIMULATOR_DIRECTORY[0]]
    assert await directory.search(query="inconnu", limit=10) == []


async def test_searches_the_accounts_it_is_given() -> None:
    lumen = MentionableAccount(name="Lumen", handle="@lumen", network=Network.FACEBOOK)

    assert await SimulatorMentionDirectory((lumen,)).search(query="", limit=5) == [lumen]
