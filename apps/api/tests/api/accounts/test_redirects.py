"""Tests of the addresses of the web app that the end of a connection sends the browser to."""

import uuid

import pytest

from fanal.api.accounts.redirects import accounts_page_of
from fanal.application.accounts.connections import ConnectionFailure, ConnectionOutcome
from fanal.domain.social_accounts import Network

WEB_APP_URL = "https://fanal.issoufi.fr"
"""Address of the web app in production."""


def test_names_the_account_just_connected() -> None:
    account_id = uuid.uuid4()

    page = accounts_page_of(
        web_app_url=WEB_APP_URL, outcome=ConnectionOutcome(account_id=account_id)
    )

    assert page == f"https://fanal.issoufi.fr/comptes?connecte={account_id}"


def test_names_the_account_just_reconnected() -> None:
    account_id = uuid.uuid4()
    outcome = ConnectionOutcome(account_id=account_id, is_reconnection=True)

    page = accounts_page_of(web_app_url=WEB_APP_URL, outcome=outcome)

    assert page == f"https://fanal.issoufi.fr/comptes?reconnecte={account_id}"


@pytest.mark.parametrize(
    ("failure", "value"),
    [
        (ConnectionFailure.REFUSED, "refus"),
        (ConnectionFailure.EXPIRED, "expire"),
        (ConnectionFailure.FAILED, "erreur"),
    ],
)
def test_tells_why_a_connection_failed(failure: ConnectionFailure, value: str) -> None:
    page = accounts_page_of(web_app_url=WEB_APP_URL, outcome=ConnectionOutcome(failure=failure))

    assert page == f"https://fanal.issoufi.fr/comptes?echec={value}"


def test_names_the_network_that_refused() -> None:
    outcome = ConnectionOutcome(failure=ConnectionFailure.REFUSED, network=Network.LINKEDIN)

    page = accounts_page_of(web_app_url=WEB_APP_URL, outcome=outcome)

    assert page == "https://fanal.issoufi.fr/comptes?echec=refus&reseau=linkedin"


def test_an_outcome_without_an_account_nor_a_reason_failed() -> None:
    page = accounts_page_of(web_app_url=WEB_APP_URL, outcome=ConnectionOutcome())

    assert page == "https://fanal.issoufi.fr/comptes?echec=erreur"


def test_an_account_wins_over_a_reason() -> None:
    account_id = uuid.uuid4()
    outcome = ConnectionOutcome(account_id=account_id, failure=ConnectionFailure.FAILED)

    assert accounts_page_of(web_app_url="http://localhost:5173", outcome=outcome) == (
        f"http://localhost:5173/comptes?connecte={account_id}"
    )
