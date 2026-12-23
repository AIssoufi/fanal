"""Tests that the values of the e-mails are those of the design tokens."""

import json
from pathlib import Path
from typing import Any

import pytest

from fanal.application.emails import style

TOKENS_FILE = Path(__file__).parents[5] / "docs" / "design-system" / "tokens.json"
"""Design tokens of the repository, the reference of the values of the e-mails."""

LIGHT = "light"
"""Theme of the e-mails."""


@pytest.fixture(scope="module")
def tokens() -> dict[str, Any]:
    """Return the design tokens."""
    tokens: dict[str, Any] = json.loads(TOKENS_FILE.read_text(encoding="utf-8"))
    return tokens


def by_name(tokens: list[dict[str, Any]]) -> dict[str, Any]:
    """Return a list of tokens by their name."""
    return {token["name"]: token for token in tokens}


def px(value: str) -> int:
    """Return the number of a value in px, such as 24 for `24px`."""
    assert value.endswith("px")
    return int(value.removesuffix("px"))


def test_copies_the_colors_of_the_light_theme(tokens: dict[str, Any]) -> None:
    colors = by_name(tokens["color"]["tokens"])

    assert {name: colors[name]["value"][LIGHT] for name in style.COLORS} == style.COLORS


def test_copies_the_type_styles(tokens: dict[str, Any]) -> None:
    styles = {text["name"]: text for group in tokens["type"]["groups"] for text in group["styles"]}

    for name, text in style.TEXT_STYLES.items():
        token = styles[name]
        assert (
            px(token["fontSize"]),
            px(token["lineHeight"]),
            token["fontWeight"],
            token.get("letterSpacing"),
        ) == (text.font_size, text.line_height, text.font_weight, text.letter_spacing), name


def test_copies_the_spacings_and_radii(tokens: dict[str, Any]) -> None:
    spaces = by_name(tokens["spacing"]["tokens"])
    radii = by_name(tokens["radius"]["tokens"])

    assert {name: px(spaces[name]["value"]) for name in style.SPACES} == style.SPACES
    assert {name: px(radii[name]["value"]) for name in style.RADII} == style.RADII


def test_writes_a_type_style_as_inline_css() -> None:
    assert style.BODY_LG.css == "font-size:15px;line-height:23px;font-weight:400"


def test_writes_the_letter_spacing_of_the_wordmark() -> None:
    assert style.WORDMARK.css == (
        "font-size:22px;line-height:28px;font-weight:700;letter-spacing:-0.01em"
    )
