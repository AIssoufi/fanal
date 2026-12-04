"""Problems of the `/internal` routes: a caller refused, or the keys of Google out of reach."""

from http import HTTPStatus

from fanal.api.auth.errors import AUTHENTICATE_HEADER, BEARER_CHALLENGE
from fanal.api.problems import ProblemError


def caller_refused() -> ProblemError:
    """Return the problem of a request without the secret or a token of Cloud Scheduler."""
    return ProblemError(
        status=HTTPStatus.UNAUTHORIZED,
        code="invalid-internal-token",
        title="Caller not allowed",
        detail=(
            "Send the OpenID Connect token of Cloud Scheduler, or INTERNAL_SECRET on a "
            "developer's machine, in `Authorization: Bearer`."
        ),
        headers={AUTHENTICATE_HEADER: BEARER_CHALLENGE},
    )


def keys_unavailable() -> ProblemError:
    """Return the problem of a token that cannot be checked, the keys of Google out of reach:
    Cloud Scheduler calls again at the next minute."""
    return ProblemError(
        status=HTTPStatus.SERVICE_UNAVAILABLE,
        code="scheduler-keys-unavailable",
        title="Token check unavailable",
        detail="The public keys of Google cannot be fetched: try again in a minute.",
    )
