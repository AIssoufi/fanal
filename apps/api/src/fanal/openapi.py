"""Export of the OpenAPI document, the contract that the web app generates its API types from.

Run it with `uv run python -m fanal.openapi --output openapi.json` from `apps/api`, or with
`pnpm api:types` from the repository root, which also regenerates the types of the web app.
Without `--output`, it writes the document to the standard output.
"""

import argparse
import json
import os
import sys
from collections.abc import Sequence
from pathlib import Path

from fanal.main import create_app

JSON_INDENT = 2
"""Indentation of the exported document, so that its changes read well in a diff."""

JAVASCRIPT_EXPONENT_FROM = 1e21
"""Size from which JavaScript writes a number with an exponent, `1e+21`, as Python does."""

TEMPORARY_SUFFIX = ".tmp"
"""End of the name of the file that the document is written to before it replaces the output."""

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


def temporary_path_of(path: Path) -> Path:
    """Return the hidden file, next to `path`, that the document is written to before replacing it.

    It sits in the same folder, so on the same file system, where `os.replace` is atomic.
    """
    return path.with_name(f".{path.name}{TEMPORARY_SUFFIX}")


def write_openapi(path: Path) -> None:
    """Write the OpenAPI document to `path`, replacing the file only once the export succeeded.

    The document is rendered first, then written to a temporary file of the same folder, which
    takes the place of `path` with `os.replace`. An export or a write that fails raises, leaves
    `path` as it was, and removes the temporary file: unlike a shell redirection, which empties the
    file before the export runs, a failure never leaves an empty document to commit.
    """
    rendered = render_openapi()
    temporary_path = temporary_path_of(path)
    try:
        temporary_path.write_text(rendered, encoding="utf-8", newline="\n")
        os.replace(temporary_path, path)
    except BaseException:
        temporary_path.unlink(missing_ok=True)
        raise


def main(arguments: Sequence[str] = ()) -> None:
    """Write the OpenAPI document to the file of `--output`, or to the standard output without it.

    `arguments` are the command line arguments, without the program name. A failed export raises,
    so `python -m fanal.openapi` exits with an error and the file of `--output` stays as it was.
    """
    parser = argparse.ArgumentParser(
        prog="python -m fanal.openapi",
        description="Export the OpenAPI document of the API, as formatted JSON.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        help="file to write the document to, replaced only once the export succeeded",
    )
    options = parser.parse_args(arguments)
    output: Path | None = options.output
    if output is None:
        sys.stdout.write(render_openapi())
        return
    if output.is_dir():
        parser.error(f"--output must name a file, not the folder {output}")
    write_openapi(output)


if __name__ == "__main__":
    main(sys.argv[1:])
