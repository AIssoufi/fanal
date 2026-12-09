"""Addresses and cookie of the sign-in with Google: the page of the web app that each end leads
to, the page to come back to, and the cookie that keeps the sign-in on its way to Google."""

from urllib.parse import urlencode

from fastapi import Response

from fanal.application.auth.google_sign_in import GoogleSignInFailure
from fanal.domain.oauth import SIGN_IN_LIFETIME, SIGN_UP_LIFETIME

START_ROUTE = "start_google_sign_in"
"""Name of the route that sends the browser to Google."""

CALLBACK_ROUTE = "end_google_sign_in"
"""Name of the route that Google sends the browser back to."""

GOOGLE_COOKIE_NAME = "fanal_google_sign_in"
"""Name of the cookie that keeps the sign-in on its way."""

GOOGLE_COOKIE_PATH = "/auth/google"
"""Routes that receive the cookie: the start and the end of the sign-in, and nothing else."""

GOOGLE_COOKIE_MAX_AGE = int(SIGN_IN_LIFETIME.total_seconds())
"""Lifetime of the cookie, in seconds: the time that Google has to send the browser back."""

SIGN_UP_COOKIE_NAME = "fanal_google_sign_up"
"""Name of the cookie that keeps the address that Google verified without an account."""

SIGN_UP_COOKIE_PATH = "/auth/google/signup"
"""Routes that receive the cookie of the sign-up: the step of the sign-up, and nothing else."""

SIGN_UP_COOKIE_MAX_AGE = int(SIGN_UP_LIFETIME.total_seconds())
"""Lifetime of the cookie of the sign-up, in seconds: the time that the step has to create the
account."""

DEFAULT_RETURN_PATH = "/"
"""Page of the web app that opens once signed in, unless another was asked for: the dashboard."""

MAX_RETURN_PATH_LENGTH = 2000
"""Longest page to come back to, so that the cookie stays well within the 4 KB of a cookie."""

LOGIN_PAGE = "/connexion"
"""Sign-in page of the web app, where a failure leads."""

SIGN_UP_PAGE = "/inscription/google"
"""Step of the sign-up of the web app, where an address without an account leads."""

FAILURE_PARAMETER = "echec"
"""Parameter of the sign-in page that tells why the sign-in with Google failed."""

RETURN_PARAMETER = "retour"
"""Parameter of the sign-in page that holds the page to come back to, as the web app names it."""

UNAVAILABLE_VALUE = "indisponible"
"""Value of `echec` when the API has no OAuth client of Google."""

FAILURE_VALUES = {
    GoogleSignInFailure.REFUSED: "refus",
    GoogleSignInFailure.EXPIRED: "expire",
    GoogleSignInFailure.NO_WORKSPACE: "sans-espace",
    GoogleSignInFailure.FAILED: "erreur",
}
"""Value of `echec` for each failure, in French as the addresses of the web app."""


def return_path_of(value: str | None) -> str:
    """Return the page of the web app to open once signed in: `value` when it is a path from the
    root of the web app, such as `/calendrier?vue=semaine`, or else the dashboard.

    A value that a browser would read as another site, such as `//evil.example` or
    `/\\evil.example`, is refused, like a value with control characters or longer than
    `MAX_RETURN_PATH_LENGTH`.
    """
    if value is None:
        return DEFAULT_RETURN_PATH
    is_root_path = value.startswith("/") and not value.startswith(("//", "/\\"))
    is_plain = value.isprintable() and len(value) <= MAX_RETURN_PATH_LENGTH
    return value if is_root_path and is_plain else DEFAULT_RETURN_PATH


def web_page_of(*, web_app_url: str, return_path: str) -> str:
    """Return the address of a page of the web app, such as `https://fanal.issoufi.fr/`."""
    return f"{web_app_url}{return_path}"


def login_page_of(*, web_app_url: str, failure: str, return_path: str | None) -> str:
    """Return the address of the sign-in page that tells why the sign-in with Google failed,
    such as `/connexion?echec=erreur&retour=%2Fcalendrier`, with the page asked for
    unless it is the dashboard."""
    query = {FAILURE_PARAMETER: failure}
    page_to_keep = None if return_path == DEFAULT_RETURN_PATH else return_path
    if page_to_keep is not None:
        query[RETURN_PARAMETER] = page_to_keep
    return f"{web_app_url}{LOGIN_PAGE}?{urlencode(query)}"


def set_google_cookie(response: Response, sealed: str) -> None:
    """Put the sealed sign-in in its cookie: `HttpOnly`, `Secure`, and `SameSite=Lax`, which a
    browser still sends when Google leads it back to the API."""
    response.set_cookie(
        GOOGLE_COOKIE_NAME,
        sealed,
        max_age=GOOGLE_COOKIE_MAX_AGE,
        path=GOOGLE_COOKIE_PATH,
        secure=True,
        httponly=True,
        samesite="lax",
    )


def clear_google_cookie(response: Response) -> None:
    """Ask the browser to drop the cookie of the sign-in, which serves once."""
    response.delete_cookie(
        GOOGLE_COOKIE_NAME,
        path=GOOGLE_COOKIE_PATH,
        secure=True,
        httponly=True,
        samesite="lax",
    )


def set_sign_up_cookie(response: Response, sealed: str) -> None:
    """Put the address that Google verified without an account in its cookie: `HttpOnly`,
    `Secure`, and `SameSite=Lax`, which a browser sends with the requests of the web app, on the
    same site as the API."""
    response.set_cookie(
        SIGN_UP_COOKIE_NAME,
        sealed,
        max_age=SIGN_UP_COOKIE_MAX_AGE,
        path=SIGN_UP_COOKIE_PATH,
        secure=True,
        httponly=True,
        samesite="lax",
    )


def clear_sign_up_cookie(response: Response) -> None:
    """Ask the browser to drop the cookie of the sign-up, once the account is created or the
    sign-up expired."""
    response.delete_cookie(
        SIGN_UP_COOKIE_NAME,
        path=SIGN_UP_COOKIE_PATH,
        secure=True,
        httponly=True,
        samesite="lax",
    )
