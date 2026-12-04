"""Hashtags of the texts of the posts, and how many posts of a team use each one."""

import re
from collections import Counter, defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass

HASHTAG_PATTERN = re.compile(r"(?<![\w#&/])#(\w*[^\W\d_]\w*)")
"""A `#` that no letter, digit, `#`, `&` or `/` comes right before, then a word that holds a
letter: `#artisanat` and `#verresoufflé`, but neither `C#`, `#2026`, `&#38;` nor the anchor of a
link (`/#contact`). The word ends at the first character that is not a letter, a digit or `_`."""

HASHTAG_MARK = "#"
"""Character that starts a hashtag."""


@dataclass(frozen=True)
class HashtagUse:
    """A hashtag of a team and how many of its posts use it."""

    tag: str
    """The hashtag with its `#`, in the spelling that most of these posts use."""
    uses: int
    """Number of posts that hold it, in their text or their thread, each counted once."""


def find_hashtags(text: str) -> list[str]:
    """Return the hashtags of a text with their `#`, in their order, each once whatever its case.

    Example:
        `find_hashtags("Ouvert ! #Artisanat #luminaire #artisanat")` gives
        `["#Artisanat", "#luminaire"]`.
    """
    found: dict[str, str] = {}
    for match in HASHTAG_PATTERN.finditer(text):
        tag = HASHTAG_MARK + match.group(1)
        found.setdefault(tag.casefold(), tag)
    return list(found.values())


def most_used_spelling(spellings: Counter[str]) -> str:
    """Return the spelling that the most posts use, the first in alphabetical order on a tie."""
    return min(spellings, key=lambda spelling: (-spellings[spelling], spelling))


def rank_hashtags(posts: Iterable[Sequence[str]], *, limit: int) -> list[HashtagUse]:
    """Return the `limit` hashtags that the most posts use, the most used first, then in
    alphabetical order.

    Args:
        posts: The texts of each post: its body, then the messages of its thread.
        limit: Most hashtags to return.

    Example:
        Two posts that hold `#artisanat` and one that holds `#Artisanat` give one hashtag,
        `#artisanat`, used by 3 posts.
    """
    uses: Counter[str] = Counter()
    spellings: defaultdict[str, Counter[str]] = defaultdict(Counter)
    for texts in posts:
        tags_of_post: dict[str, str] = {}
        for text in texts:
            for tag in find_hashtags(text):
                tags_of_post.setdefault(tag.casefold(), tag)
        for key, tag in tags_of_post.items():
            uses[key] += 1
            spellings[key][tag] += 1
    ranked = sorted(uses, key=lambda key: (-uses[key], key))
    return [
        HashtagUse(tag=most_used_spelling(spellings[key]), uses=uses[key]) for key in ranked[:limit]
    ]
