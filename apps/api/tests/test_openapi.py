"""Tests of the OpenAPI export that the web app generates its API types from."""

import json
from pathlib import Path

import pytest

from fanal.openapi import main, render_openapi

COMMITTED_DOCUMENT = Path(__file__).resolve().parents[1] / "openapi.json"
"""Document committed in `apps/api`, read by `pnpm api:types` to generate the web types."""


def test_committed_document_is_up_to_date() -> None:
    message = "apps/api/openapi.json is out of date: run `pnpm api:types`"
    assert COMMITTED_DOCUMENT.read_text(encoding="utf-8") == render_openapi(), message


def test_document_is_valid_json_with_the_routes() -> None:
    document = json.loads(render_openapi())

    assert document["openapi"].startswith("3.")
    assert document["info"]["title"] == "Fanal API"
    assert "/health" in document["paths"]


def test_document_keeps_non_ascii_characters_and_ends_with_a_newline() -> None:
    rendered = render_openapi()

    assert "\\u" not in rendered
    assert rendered.endswith("}\n")


def test_main_writes_the_document_to_the_standard_output(
    capsys: pytest.CaptureFixture[str],
) -> None:
    main()

    assert capsys.readouterr().out == render_openapi()
