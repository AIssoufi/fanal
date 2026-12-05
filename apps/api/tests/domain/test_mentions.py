"""Tests of the search of the accounts to mention."""

import pytest

from fanal.domain.mentions import MentionableAccount, fold, matches, search_accounts
from fanal.domain.social_accounts import Network

LYON = MentionableAccount(name="Ville de Lyon", handle="@villedelyon", network=Network.X)
ELODIE = MentionableAccount(name="Élodie Garnier", handle="@elodie_g", network=Network.LINKEDIN)
ACCOUNTS = (LYON, ELODIE)


@pytest.mark.parametrize(
    ("text", "folded"),
    [("Élodie Garnier", "elodie garnier"), ("ÇA", "ca"), ("Straße", "strasse"), ("", "")],
)
def test_folds_the_accents_and_the_case(text: str, folded: str) -> None:
    assert fold(text) == folded


@pytest.mark.parametrize(
    "query", ["Lyon", "lyon", "LYON", "ville de", "@ville", "villedelyon", "  lyon  "]
)
def test_matches_a_part_of_the_name_or_of_the_handle(query: str) -> None:
    assert matches(LYON, query)


@pytest.mark.parametrize("query", ["elodie", "ÉLODIE", "Elodie G", "@elodie_"])
def test_matches_whatever_the_accents(query: str) -> None:
    assert matches(ELODIE, query)


@pytest.mark.parametrize("query", ["", "   ", "\t"])
def test_matches_every_account_for_a_blank_query(query: str) -> None:
    assert matches(LYON, query)


@pytest.mark.parametrize("query", ["Paris", "@lyon", "lyon de", "villedelyon2"])
def test_rejects_what_neither_holds(query: str) -> None:
    assert not matches(LYON, query)


def test_searches_in_the_order_of_the_accounts() -> None:
    assert search_accounts(ACCOUNTS, query="", limit=5) == [LYON, ELODIE]
    assert search_accounts(ACCOUNTS, query="garnier", limit=5) == [ELODIE]
    assert search_accounts(ACCOUNTS, query="nobody", limit=5) == []


@pytest.mark.parametrize(("limit", "count"), [(1, 1), (2, 2), (3, 2)])
def test_returns_at_most_the_limit(limit: int, count: int) -> None:
    assert search_accounts(ACCOUNTS, query="", limit=limit) == list(ACCOUNTS[:count])


def test_finds_nothing_in_an_empty_directory() -> None:
    assert search_accounts((), query="lyon", limit=5) == []
