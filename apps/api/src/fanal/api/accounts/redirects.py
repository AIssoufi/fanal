"""Addresses of the web app that the end of a connection sends the user back to."""

from urllib.parse import urlencode

from fanal.application.accounts.connections import ConnectionFailure, ConnectionOutcome

CALLBACK_ROUTE = "finish_account_connection"
"""Name of the route that a network sends the user back to."""

ACCOUNTS_PAGE = "/comptes"
"""Page of the web app that lists the social accounts."""

CONNECTED_PARAMETER = "connecte"
"""Parameter of the accounts page that holds the id of the account just connected."""

RECONNECTED_PARAMETER = "reconnecte"
"""Parameter of the accounts page that holds the id of the account just reconnected."""

FAILURE_PARAMETER = "echec"
"""Parameter of the accounts page that tells why a connection failed."""

NETWORK_PARAMETER = "reseau"
"""Parameter of the accounts page that names the network that answered with an error."""

FAILURE_VALUES = {
    ConnectionFailure.REFUSED: "refus",
    ConnectionFailure.EXPIRED: "expire",
    ConnectionFailure.FAILED: "erreur",
}
"""Value of `echec` for each failure, in French as the addresses of the web app."""


def accounts_page_of(*, web_app_url: str, outcome: ConnectionOutcome) -> str:
    """Return the address of the accounts page of the web app that tells the outcome of a
    connection, such as `/comptes?connecte=<id>`, `/comptes?reconnecte=<id>` after a
    reconnection, or `/comptes?echec=refus&reseau=linkedin`, with the network when it answered
    with the error."""
    if outcome.account_id is not None:
        parameter = RECONNECTED_PARAMETER if outcome.is_reconnection else CONNECTED_PARAMETER
        query = {parameter: str(outcome.account_id)}
    else:
        failure = outcome.failure or ConnectionFailure.FAILED
        query = {FAILURE_PARAMETER: FAILURE_VALUES[failure]}
        if outcome.network is not None:
            query[NETWORK_PARAMETER] = outcome.network.value
    return f"{web_app_url}{ACCOUNTS_PAGE}?{urlencode(query)}"
