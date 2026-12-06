"""Logs of the API on Cloud Run: one JSON line per record, whose severity Cloud Logging reads.

Cloud Run hands each line of the standard output to Cloud Logging, which reads a JSON line as a
structured entry: its `severity` sets the level of the entry, and its `message` the text shown in
the Logs Explorer. Uvicorn applies `apps/api/logging.json` in the image (`--log-config`), which
writes the records of the API from INFO up with this formatter (docs/deployment.md, "Logs").
"""

import json
import logging

SEVERITY_FLOORS = (
    (logging.CRITICAL, "CRITICAL"),
    (logging.ERROR, "ERROR"),
    (logging.WARNING, "WARNING"),
    (logging.INFO, "INFO"),
)
"""Lowest Python level of each severity of Cloud Logging, from the highest; below, `DEBUG`."""

LOWEST_SEVERITY = "DEBUG"
"""Severity of the records below INFO, custom levels included."""


def severity_of(level: int) -> str:
    """Return the severity of Cloud Logging for a level of Python, custom levels included.

    A custom level takes the severity of the standard level just below it: level 25, between
    INFO and WARNING, is `INFO`.

    Example:
        >>> severity_of(logging.WARNING)
        'WARNING'
        >>> severity_of(25)
        'INFO'
    """
    for floor, severity in SEVERITY_FLOORS:
        if level >= floor:
            return severity
    return LOWEST_SEVERITY


class CloudLoggingFormatter(logging.Formatter):
    """Writes each record as one JSON line: its severity, its message and the name of its logger.

    The traceback of an exception, and the stack of `stack_info`, follow the message on new lines,
    inside the same entry, where Error Reporting finds them.
    """

    def format(self, record: logging.LogRecord) -> str:
        """Return the record as one line of JSON, non-ASCII characters kept."""
        message = record.getMessage()
        if record.exc_info:
            message = f"{message}\n{self.formatException(record.exc_info)}"
        if record.stack_info:
            message = f"{message}\n{self.formatStack(record.stack_info)}"
        entry = {
            "severity": severity_of(record.levelno),
            "message": message,
            "logger": record.name,
        }
        return json.dumps(entry, ensure_ascii=False)
