"""Tests of the OpenAPI export that the web app generates its API types from."""

import json
import math
from pathlib import Path

import pytest

from fanal.openapi import JsonValue, as_javascript_numbers, main, render_openapi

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


def _whole_floats(value: JsonValue) -> list[float]:
    """Return the whole floats of a JSON value, which JavaScript writes as integers."""
    if isinstance(value, dict):
        return [number for item in value.values() for number in _whole_floats(item)]
    if isinstance(value, list):
        return [number for item in value for number in _whole_floats(item)]
    if not isinstance(value, float):
        return []
    return [value] if value.is_integer() else []


def test_document_writes_its_numbers_as_javascript_does() -> None:
    document = json.loads(render_openapi())

    assert _whole_floats(document) == []


@pytest.mark.parametrize(
    ("value", "expected"),
    [
        pytest.param(0.0, 0, id="zero"),
        pytest.param(-0.0, 0, id="negative zero"),
        pytest.param(-2.0, -2, id="negative whole float"),
        pytest.param(1e20, 100_000_000_000_000_000_000, id="largest without an exponent"),
        pytest.param(0.5, 0.5, id="fraction"),
        pytest.param(3, 3, id="integer"),
        pytest.param(True, True, id="boolean"),
        pytest.param("0.0", "0.0", id="text"),
        pytest.param(None, None, id="null"),
    ],
)
def test_as_javascript_numbers_writes_whole_floats_as_integers(
    value: JsonValue, expected: JsonValue
) -> None:
    converted = as_javascript_numbers(value)

    assert converted == expected
    assert type(converted) is type(expected)


@pytest.mark.parametrize(
    "value",
    [
        pytest.param(1e21, id="exponent threshold"),
        pytest.param(-1e22, id="beyond the threshold"),
        pytest.param(math.inf, id="infinity"),
        pytest.param(math.nan, id="not a number"),
    ],
)
def test_as_javascript_numbers_keeps_the_floats_that_javascript_writes_alike(value: float) -> None:
    converted = as_javascript_numbers(value)

    assert isinstance(converted, float)
    assert json.dumps(converted) == json.dumps(value)


def test_as_javascript_numbers_converts_lists_and_objects_at_every_depth() -> None:
    document: JsonValue = {
        "minimum": 0.0,
        "items": [{"maximum": 10.0, "multipleOf": 0.5}, [2.0]],
        "empty": {},
        "none": [],
    }

    assert as_javascript_numbers(document) == {
        "minimum": 0,
        "items": [{"maximum": 10, "multipleOf": 0.5}, [2]],
        "empty": {},
        "none": [],
    }
    assert json.dumps(as_javascript_numbers(document)) == (
        '{"minimum": 0, "items": [{"maximum": 10, "multipleOf": 0.5}, [2]], '
        '"empty": {}, "none": []}'
    )


def test_document_keeps_non_ascii_characters_and_ends_with_a_newline() -> None:
    rendered = render_openapi()

    assert "\\u" not in rendered
    assert rendered.endswith("}\n")


def test_main_writes_the_document_to_the_standard_output(
    capsys: pytest.CaptureFixture[str],
) -> None:
    main()

    assert capsys.readouterr().out == render_openapi()
