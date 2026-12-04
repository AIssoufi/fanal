"""Tests of the hashtags of the texts and of their ranking."""

import pytest

from fanal.domain.hashtags import HashtagUse, find_hashtags, rank_hashtags


@pytest.mark.parametrize(
    ("text", "expected"),
    [
        ("Nos suspensions arrivent jeudi.", []),
        ("", []),
        ("#artisanat", ["#artisanat"]),
        ("Arrivage #luminaire #artisanat", ["#luminaire", "#artisanat"]),
        ("(#verresoufflé !) et #fait_main.", ["#verresoufflé", "#fait_main"]),
        ("#Lumen2026 et #2026", ["#Lumen2026"]),
        ("l’#atelier", ["#atelier"]),
        ("#Artisanat puis #artisanat", ["#Artisanat"]),
        ("C# et F#", []),
        ("Cuivre &#38; laiton", []),
        ("https://maisonlumen.fr/#contact", []),
        ("##double", []),
        ("# seul", []),
    ],
    ids=[
        "none",
        "empty",
        "alone",
        "in their order",
        "ends at a mark, accents kept",
        "needs a letter",
        "after an apostrophe",
        "once whatever its case",
        "glued to a word",
        "html entity",
        "anchor of a link",
        "doubled mark",
        "mark alone",
    ],
)
def test_finds_the_hashtags_of_a_text(text: str, expected: list[str]) -> None:
    assert find_hashtags(text) == expected


def test_counts_each_post_once_with_its_thread() -> None:
    posts = [
        ("#artisanat et #artisanat", "Suite #artisanat #luminaire"),
        ("Rien ici", "Le fil dit #luminaire et #artisanat"),
        ("#Artisanat",),
    ]

    assert rank_hashtags(posts, limit=10) == [
        HashtagUse(tag="#artisanat", uses=3),
        HashtagUse(tag="#luminaire", uses=2),
    ]


def test_ranks_by_uses_then_alphabetically_up_to_the_limit() -> None:
    posts = [("#b #c",), ("#a #c",), ("#d",), ("#c",)]

    assert rank_hashtags(posts, limit=3) == [
        HashtagUse(tag="#c", uses=3),
        HashtagUse(tag="#a", uses=1),
        HashtagUse(tag="#b", uses=1),
    ]
    assert rank_hashtags(posts, limit=1) == [HashtagUse(tag="#c", uses=3)]
    assert rank_hashtags([], limit=6) == []


@pytest.mark.parametrize(
    ("spellings", "expected"),
    [
        (["#MaisonLumen", "#maisonlumen", "#MaisonLumen"], "#MaisonLumen"),
        (["#maisonlumen", "#MaisonLumen"], "#MaisonLumen"),
    ],
    ids=["the most used", "alphabetical on a tie"],
)
def test_keeps_the_spelling_that_most_posts_use(spellings: list[str], expected: str) -> None:
    posts = [(spelling,) for spelling in spellings]

    assert rank_hashtags(posts, limit=1) == [HashtagUse(tag=expected, uses=len(spellings))]
