"""Error tracking with Sentry: the unhandled errors of the API reach its Sentry project.

The Sentry SDK instruments FastAPI by itself once it starts. It sends no personal data and no
performance trace by default, which keeps the project within the free Developer plan.
"""

import logging

import sentry_sdk
from sentry_sdk.utils import BadDsn

RELEASE_PREFIX = "fanal-api@"
"""Prefix of the release that Sentry files the errors under, followed by the API version."""

logger = logging.getLogger(__name__)


def start_error_tracking(*, dsn: str | None, environment: str, version: str) -> bool:
    """Start sending the errors of the API to Sentry, when a DSN is set.

    Without a DSN, as on a developer's machine and in the tests, nothing starts. A DSN that
    Sentry rejects is logged, and the API runs without error tracking rather than not at all.
    Call it before the FastAPI application exists, so that Sentry instruments its routes.

    Returns:
        Whether Sentry started.
    """
    clean_dsn = (dsn or "").strip()
    if not clean_dsn:
        return False
    try:
        sentry_sdk.init(dsn=clean_dsn, environment=environment, release=RELEASE_PREFIX + version)
    except BadDsn:
        logger.warning("SENTRY_DSN is not a valid Sentry DSN: the API runs without Sentry.")
        return False
    return True
