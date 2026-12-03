"""Export of the OpenAPI document, the contract that the web app generates its API types from.

Run it with `uv run python -m fanal.openapi > openapi.json` from `apps/api`, or with
`pnpm api:types` from the repository root, which also regenerates the types of the web app.
"""

import json
import sys

from fanal.main import create_app

JSON_INDENT = 2
"""Indentation of the exported document, so that its changes read well in a diff."""


def render_openapi() -> str:
    """Return the OpenAPI document of the application as formatted JSON, ending with a newline."""
    document = create_app().openapi()
    return json.dumps(document, indent=JSON_INDENT, ensure_ascii=False) + "\n"


def main() -> None:
    """Write the OpenAPI document to the standard output."""
    sys.stdout.write(render_openapi())


if __name__ == "__main__":
    main()
