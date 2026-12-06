"""Tests of the logs of the API on Cloud Run: the formatter, and `logging.json` of the image."""

import json
import logging
import logging.config
import sys
from collections.abc import Iterator
from pathlib import Path
from types import TracebackType

import pytest

from fanal.adapters.cloud_logging import CloudLoggingFormatter, severity_of

LOGGING_CONFIG = Path(__file__).resolve().parents[2] / "logging.json"
"""Configuration of the logs that Uvicorn applies in the image, with `--log-config`."""

CONFIGURED_LOGGERS = ("", "fanal", "uvicorn", "uvicorn.access", "sqlalchemy.engine", "httpx")
"""Loggers that `logging.json` sets, or leaves to the root, whose state each test restores."""

type ExcInfo = (
    tuple[type[BaseException], BaseException, TracebackType | None] | tuple[None, None, None]
)
"""Exception of a record, as `sys.exc_info` gives it."""


def _record(
    message: str,
    *args: object,
    level: int = logging.INFO,
    exc_info: ExcInfo | None = None,
    stack_info: str | None = None,
) -> logging.LogRecord:
    """Build a record of the logger `fanal.tests`, as a call of `logger.log` would."""
    record = logging.LogRecord("fanal.tests", level, __file__, 1, message, args, exc_info)
    record.stack_info = stack_info
    return record


@pytest.mark.parametrize(
    ("level", "severity"),
    [
        pytest.param(logging.CRITICAL + 10, "CRITICAL", id="above critical"),
        pytest.param(logging.CRITICAL, "CRITICAL", id="critical"),
        pytest.param(logging.CRITICAL - 1, "ERROR", id="below critical"),
        pytest.param(logging.ERROR, "ERROR", id="error"),
        pytest.param(logging.ERROR - 1, "WARNING", id="below error"),
        pytest.param(logging.WARNING, "WARNING", id="warning"),
        pytest.param(logging.WARNING - 1, "INFO", id="below warning"),
        pytest.param(logging.INFO, "INFO", id="info"),
        pytest.param(logging.INFO - 1, "DEBUG", id="below info"),
        pytest.param(logging.DEBUG, "DEBUG", id="debug"),
        pytest.param(logging.NOTSET, "DEBUG", id="not set"),
        pytest.param(-5, "DEBUG", id="negative"),
    ],
)
def test_severity_of_maps_each_level_to_the_severity_just_below(level: int, severity: str) -> None:
    assert severity_of(level) == severity


def test_formatter_writes_one_line_of_json_with_the_severity_and_the_logger() -> None:
    line = CloudLoggingFormatter().format(
        _record("E-mail to %s not sent:\n%s", "camille@maisonlumen.fr", "Réinitialisation")
    )

    assert "\n" not in line
    assert json.loads(line) == {
        "severity": "INFO",
        "message": "E-mail to camille@maisonlumen.fr not sent:\nRéinitialisation",
        "logger": "fanal.tests",
    }
    assert "Réinitialisation" in line


def test_formatter_keeps_an_empty_message() -> None:
    line = CloudLoggingFormatter().format(_record("", level=logging.WARNING))

    assert json.loads(line) == {"severity": "WARNING", "message": "", "logger": "fanal.tests"}


def test_formatter_adds_the_traceback_of_an_exception_to_the_message() -> None:
    try:
        raise ValueError("bad value")
    except ValueError:
        exc_info = sys.exc_info()

    line = CloudLoggingFormatter().format(
        _record("The job failed.", level=logging.ERROR, exc_info=exc_info)
    )

    entry = json.loads(line)
    assert entry["severity"] == "ERROR"
    assert entry["message"].startswith("The job failed.\nTraceback (most recent call last):")
    assert entry["message"].endswith("ValueError: bad value")


def test_formatter_adds_the_stack_to_the_message() -> None:
    line = CloudLoggingFormatter().format(_record("Here.", stack_info="Stack (most recent call)"))

    assert json.loads(line)["message"] == "Here.\nStack (most recent call)"


@pytest.fixture
def restored_logging() -> Iterator[None]:
    """Give back their level, handlers and propagation to the loggers that a test configures."""
    loggers = [logging.getLogger(name) for name in CONFIGURED_LOGGERS]
    states = [
        (logger, logger.level, list(logger.handlers), logger.propagate, logger.disabled)
        for logger in loggers
    ]
    yield
    for logger, level, handlers, propagate, disabled in states:
        for handler in list(logger.handlers):
            logger.removeHandler(handler)
        for handler in handlers:
            logger.addHandler(handler)
        logger.setLevel(level)
        logger.propagate = propagate
        logger.disabled = disabled


@pytest.mark.usefixtures("restored_logging")
def test_logging_config_writes_the_api_from_info_and_the_libraries_from_warning(
    capsys: pytest.CaptureFixture[str],
) -> None:
    logging.config.dictConfig(json.loads(LOGGING_CONFIG.read_text(encoding="utf-8")))

    logging.getLogger("fanal.adapters.email.demo_filter").info("E-mail not sent.")
    logging.getLogger("fanal.main").debug("Hidden detail.")
    logging.getLogger("uvicorn.error").info("Started server process.")
    logging.getLogger("uvicorn.access").info("GET /health 200")
    logging.getLogger("sqlalchemy.engine").info("SELECT 1")
    logging.getLogger("httpx").info("HTTP Request: POST https://api.resend.com/emails")
    logging.getLogger("httpx").warning("Retrying the request.")

    entries = [json.loads(line) for line in capsys.readouterr().out.splitlines()]
    assert entries == [
        {
            "severity": "INFO",
            "message": "E-mail not sent.",
            "logger": "fanal.adapters.email.demo_filter",
        },
        {"severity": "INFO", "message": "Started server process.", "logger": "uvicorn.error"},
        {"severity": "INFO", "message": "GET /health 200", "logger": "uvicorn.access"},
        {"severity": "WARNING", "message": "Retrying the request.", "logger": "httpx"},
    ]
