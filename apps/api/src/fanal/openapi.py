"""Export of the OpenAPI document, the contract that the web app generates its API types from.

Run it with `uv run python -m fanal.openapi > openapi.json` from `apps/api`, or with
`pnpm api:types` from the repository root, which also regenerates the types of the web app.
"""

import json
import sys

from fanal.main import create_app

JSON_INDENT = 2
"""Indentation of the exported document, so that its changes read well in a diff."""

JAVASCRIPT_EXPONENT_FROM = 1e21
"""Size from which JavaScript writes a number with an exponent, `1e+21`, as Python does."""

type JsonValue = dict[str, JsonValue] | list[JsonValue] | str | int | float | bool | None
"""Value of a JSON document, as `json.loads` gives it."""


def as_javascript_numbers(value: JsonValue) -> JsonValue:
    """Return the value with each whole float as an integer, as JavaScript writes it.

    Python writes `0.0` where `JSON.stringify` writes `0`. release-please rewrites the whole
    document with `JSON.stringify` when it changes its version, so without this its release pull
    request would change every whole float too, and the document would no longer match the API.
    Lists and objects are converted at every depth; other values stay as they are.
    """
    if isinstance(value, dict):
        return {key: as_javascript_numbers(item) for key, item in value.items()}
    if isinstance(value, list):
        return [as_javascript_numbers(item) for item in value]
    if not isinstance(value, float):
        return value
    is_written_as_integer = value.is_integer() and abs(value) < JAVASCRIPT_EXPONENT_FROM
    return int(value) if is_written_as_integer else value


def render_openapi() -> str:
    """Return the OpenAPI document of the application as formatted JSON, ending with a newline.

    Its numbers are written as JavaScript writes them, so that the version bump of release-please
    changes nothing else.
    """
    document = as_javascript_numbers(create_app().openapi())
    return json.dumps(document, indent=JSON_INDENT, ensure_ascii=False) + "\n"


def main() -> None:
    """Write the OpenAPI document to the standard output."""
    sys.stdout.write(render_openapi())


if __name__ == "__main__":
    main()
