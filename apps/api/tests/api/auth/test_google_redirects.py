"""Tests of the addresses of the sign-in with Google: the page to come back to, which never leads
out of the web app, and the sign-in page that tells a failure."""

import pytest

from fanal.api.auth.google_redirects import (
    DEFAULT_RETURN_PATH,
    MAX_RETURN_PATH_LENGTH,
    login_page_of,
    return_path_of,
    web_page_of,
)

WEB_APP_URL = "https://fanal.issoufi.fr"
"""Address of the web app of production."""


@pytest.mark.parametrize(
    "value",
    [
        "/",
        "/calendrier?vue=semaine",
        "/publications/0b0c7ae8?onglet=apercu#cibles",
        "/réglages",
        "/" + "a" * (MAX_RETURN_PATH_LENGTH - 1),
    ],
)
def test_keeps_a_page_of_the_web_app(value: str) -> None:
    assert return_path_of(value) == value


@pytest.mark.parametrize(
    "value",
    [
        None,
        "",
        "calendrier",
        "//evil.example",
        "/\\evil.example",
        "https://evil.example",
        "@evil.example",
        "/calendrier\nSet-Cookie: x=1",
        "/calendrier\t",
        "/" + "a" * MAX_RETURN_PATH_LENGTH,
    ],
)
def test_opens_the_dashboard_for_anything_else(value: str | None) -> None:
    assert return_path_of(value) == DEFAULT_RETURN_PATH


def test_leads_to_a_page_of_the_web_app() -> None:
    assert web_page_of(web_app_url=WEB_APP_URL, return_path="/brouillons") == (
        "https://fanal.issoufi.fr/brouillons"
    )


def test_tells_a_failure_with_the_page_asked_for() -> None:
    page = login_page_of(
        web_app_url=WEB_APP_URL, failure="compte-inconnu", return_path="/calendrier?vue=semaine"
    )

    assert page == (
        "https://fanal.issoufi.fr/connexion?echec=compte-inconnu"
        "&retour=%2Fcalendrier%3Fvue%3Dsemaine"
    )


@pytest.mark.parametrize("return_path", [None, DEFAULT_RETURN_PATH])
def test_tells_a_failure_without_the_dashboard(return_path: str | None) -> None:
    page = login_page_of(web_app_url=WEB_APP_URL, failure="refus", return_path=return_path)

    assert page == "https://fanal.issoufi.fr/connexion?echec=refus"
