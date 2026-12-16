"""Tests of the OpenAPI export that the web app generates its API types from."""

import json
import math
import os
import subprocess
import sys
from pathlib import Path

import pytest

from fanal import openapi
from fanal.openapi import (
    JsonValue,
    as_javascript_numbers,
    main,
    render_openapi,
    temporary_path_of,
    write_openapi,
)

COMMITTED_DOCUMENT = Path(__file__).resolve().parents[1] / "openapi.json"
"""Document committed in `apps/api`, read by `pnpm api:types` to generate the web types."""

PREVIOUS_DOCUMENT = '{"openapi": "3.1.0"}\n'
"""Content of an output file before an export, which a failed export must leave as it was."""

ARGUMENT_ERROR_EXIT_CODE = 2
"""Exit code of `argparse` when the command line arguments are wrong."""

UNCAUGHT_ERROR_EXIT_CODE = 1
"""Exit code of Python when an exception ends the program."""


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


def test_main_writes_the_document_to_the_output_file(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    output = tmp_path / "openapi.json"

    main(["--output", str(output)])

    assert output.read_text(encoding="utf-8") == render_openapi()
    assert capsys.readouterr().out == ""
    assert sorted(tmp_path.iterdir()) == [output]


def test_write_openapi_replaces_an_existing_document(tmp_path: Path) -> None:
    output = tmp_path / "openapi.json"
    output.write_text(PREVIOUS_DOCUMENT, encoding="utf-8")

    write_openapi(output)

    assert output.read_text(encoding="utf-8") == render_openapi()
    assert sorted(tmp_path.iterdir()) == [output]


def test_temporary_path_is_a_hidden_file_next_to_the_output(tmp_path: Path) -> None:
    output = tmp_path / "openapi.json"

    assert temporary_path_of(output) == tmp_path / ".openapi.json.tmp"


def test_failed_export_leaves_the_document_as_it_was(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    output = tmp_path / "openapi.json"
    output.write_text(PREVIOUS_DOCUMENT, encoding="utf-8")

    def fail_to_build_the_app() -> None:
        raise RuntimeError("the API does not import")

    monkeypatch.setattr(openapi, "create_app", fail_to_build_the_app)

    with pytest.raises(RuntimeError, match="the API does not import"):
        main(["--output", str(output)])

    assert output.read_text(encoding="utf-8") == PREVIOUS_DOCUMENT
    assert sorted(tmp_path.iterdir()) == [output]


def test_failed_replacement_leaves_the_document_and_no_temporary_file(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    output = tmp_path / "openapi.json"
    output.write_text(PREVIOUS_DOCUMENT, encoding="utf-8")

    def fail_to_replace(source: Path, destination: Path) -> None:
        raise PermissionError(f"cannot replace {destination} with {source}")

    monkeypatch.setattr(os, "replace", fail_to_replace)

    with pytest.raises(PermissionError):
        write_openapi(output)

    assert output.read_text(encoding="utf-8") == PREVIOUS_DOCUMENT
    assert sorted(tmp_path.iterdir()) == [output]


def test_write_openapi_fails_when_the_folder_is_missing(tmp_path: Path) -> None:
    output = tmp_path / "missing" / "openapi.json"

    with pytest.raises(FileNotFoundError):
        write_openapi(output)

    assert list(tmp_path.iterdir()) == []


def test_main_refuses_a_folder_as_output(
    tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    with pytest.raises(SystemExit) as raised:
        main(["--output", str(tmp_path)])

    assert raised.value.code == ARGUMENT_ERROR_EXIT_CODE
    assert "--output must name a file" in capsys.readouterr().err
    assert list(tmp_path.iterdir()) == []


def test_command_exits_with_an_error_and_keeps_the_document_when_the_export_fails(
    tmp_path: Path,
) -> None:
    output = tmp_path / "openapi.json"
    output.write_text(PREVIOUS_DOCUMENT, encoding="utf-8")
    # A setting the API cannot read: building the app, and so the export, fails.
    environment = {**os.environ, "SIGNUPS_PER_HOUR": "not a number"}

    completed = subprocess.run(  # noqa: S603 (the interpreter of the tests, fixed arguments)
        [sys.executable, "-m", "fanal.openapi", "--output", str(output)],
        capture_output=True,
        text=True,
        check=False,
        cwd=tmp_path,
        env=environment,
    )

    assert completed.returncode == UNCAUGHT_ERROR_EXIT_CODE
    assert "signups_per_hour" in completed.stderr
    assert completed.stdout == ""
    assert output.read_text(encoding="utf-8") == PREVIOUS_DOCUMENT
    assert sorted(tmp_path.iterdir()) == [output]
