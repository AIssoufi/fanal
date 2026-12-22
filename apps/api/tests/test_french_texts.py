"""Tests of the spaces of the French texts that the API gives its users."""

import ast
import re
from pathlib import Path

import pytest

SOURCES = Path(__file__).parents[1] / "src" / "fanal"

EMAIL_SOURCES = SOURCES / "application" / "emails"
"""The e-mails write ordinary spaces: `keep_french_punctuation` replaces them when it renders."""

BREAKING_SPACE = re.compile(r"« | »| [:;!?](?![\w=:.])")
"""An ordinary space where French typography wants a no-break one."""

DOCUMENTATION_ARGUMENTS = {"description", "summary"}
"""Arguments whose text documents the API in English, and may quote the interface."""


def find_breaking_texts(source: str) -> list[str]:
    """Return the strings of a Python source with a breaking space next to French punctuation,
    apart from its docstrings and from the documentation of the API."""
    tree = ast.parse(source)
    ignored: set[ast.AST] = set()
    for node in ast.walk(tree):
        if isinstance(node, ast.Expr):
            ignored.update(ast.walk(node.value) if isinstance(node.value, ast.Constant) else ())
        elif isinstance(node, ast.keyword) and node.arg in DOCUMENTATION_ARGUMENTS:
            ignored.update(ast.walk(node.value))
    return [
        node.value
        for node in ast.walk(tree)
        if isinstance(node, ast.Constant)
        and isinstance(node.value, str)
        and node not in ignored
        and BREAKING_SPACE.search(node.value)
    ]


def test_the_texts_keep_french_punctuation_with_its_word() -> None:
    breaking = {
        str(path.relative_to(SOURCES)): texts
        for path in sorted(SOURCES.rglob("*.py"))
        if not path.is_relative_to(EMAIL_SOURCES)
        and (texts := find_breaking_texts(path.read_text(encoding="utf-8")))
    }

    assert breaking == {}


@pytest.mark.parametrize(
    ("source", "expected"),
    [
        ('TEXT = "Rôle : lecteur"', ["Rôle : lecteur"]),
        ('TEXT = "Rôle :"', ["Rôle :"]),
        ('TEXT = "« Fil\\u00a0»"', ["« Fil\u00a0»"]),
        ('TEXT = "«\\u00a0Fil »."', ["«\u00a0Fil »."]),
        ('TEXT = f"{name} : absent"', [" : absent"]),
        ('TEXT = "Rôle\\u00a0: «\\u00a0Lecteur\\u00a0»."', []),
        ('TEXT = "a := b, c != d, 6,4:1"', []),
        ('"""Docstring : ignored."""', []),
        ('Field(description="Cancels « Annuler »")', []),
        ("", []),
    ],
    ids=[
        "colon",
        "colon at the end",
        "opening quote",
        "closing quote before a full stop",
        "after a value",
        "no-break spaces",
        "operators and ratios",
        "docstring",
        "documentation of the API",
        "empty",
    ],
)
def test_finds_the_breaking_spaces(source: str, expected: list[str]) -> None:
    assert find_breaking_texts(source) == expected
