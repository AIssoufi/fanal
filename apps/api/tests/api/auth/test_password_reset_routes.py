"""Tests of the password reset routes on in-memory doubles: bodies and problems.

The tests of `test_database.py` run the whole reset on Postgres.
"""

from datetime import timedelta
from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from tests.api.utils import assert_problem
from tests.application.auth.fakes import HASH_PREFIX, PASSWORD, START, FakeServices

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

TOKEN = "q3J5mV0sZ8xL1tR7wC2nB6yK4hD9fG0aP5eU8iO3jM"  # noqa: S105 (link of the tests)
"""Token of the link of the tests."""

NEW_PASSWORD = "Phare2027"  # noqa: S105 (password of the tests)
"""Password chosen with the link."""


@pytest.fixture
def account(fakes: FakeServices) -> FakeServices:
    """Doubles with the account of Camille Roux and a link of theirs, valid for an hour."""
    user = fakes.accounts.add_user(email=EMAIL)
    fakes.password_resets.add_link(
        user_id=user.id, token=TOKEN, expires_at=START + timedelta(hours=1)
    )
    return fakes


def test_answers_the_same_whether_the_account_exists_or_not(
    auth_client: TestClient, fakes: FakeServices
) -> None:
    fakes.accounts.add_user(email=EMAIL)

    known = auth_client.post("/auth/password-reset", json={"email": "Camille@MaisonLumen.fr"})
    unknown = auth_client.post("/auth/password-reset", json={"email": "nobody@maisonlumen.fr"})

    for response in (known, unknown):
        assert response.status_code == HTTPStatus.ACCEPTED
        assert response.content == b""
    [job] = fakes.jobs.jobs
    assert job.payload["to"] == EMAIL


@pytest.mark.parametrize(
    ("body", "code"),
    [
        ({}, "missing"),
        ({"email": "camille"}, "incomplete_email"),
        ({"email": "a" * 321}, "string_too_long"),
        ({"email": 42}, "string_type"),
    ],
)
def test_refuses_a_request_without_a_complete_address(
    auth_client: TestClient, body: dict[str, object], code: str
) -> None:
    response = auth_client.post("/auth/password-reset", json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(e["field"], e["code"]) for e in response.json()["errors"]] == [("email", code)]


def test_asks_to_wait_after_three_requests(auth_client: TestClient) -> None:
    for _ in range(3):
        auth_client.post("/auth/password-reset", json={"email": EMAIL})

    response = auth_client.post("/auth/password-reset", json={"email": EMAIL})

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")
    assert response.headers["retry-after"] == "3600"


@pytest.mark.usefixtures("account")
def test_tells_the_address_of_a_valid_link(auth_client: TestClient) -> None:
    response = auth_client.post("/auth/password-reset/check", json={"token": TOKEN})

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {"email": EMAIL}


@pytest.mark.usefixtures("account")
@pytest.mark.parametrize("route", ["/auth/password-reset/check", "/auth/password-reset/confirm"])
def test_refuses_an_unknown_or_expired_link(
    auth_client: TestClient, fakes: FakeServices, route: str
) -> None:
    unknown = auth_client.post(route, json={"token": "unknown", "password": NEW_PASSWORD})
    fakes.clock.advance(timedelta(hours=1))
    expired = auth_client.post(route, json={"token": TOKEN, "password": NEW_PASSWORD})

    for response in (unknown, expired):
        assert_problem(response, status=HTTPStatus.BAD_REQUEST, code="invalid-reset-link")


@pytest.mark.parametrize(
    ("token", "code"), [(None, "missing"), ("", "string_too_short"), ("a" * 65, "string_too_long")]
)
def test_refuses_a_malformed_token(auth_client: TestClient, token: str | None, code: str) -> None:
    body = {} if token is None else {"token": token}

    response = auth_client.post("/auth/password-reset/check", json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(e["field"], e["code"]) for e in response.json()["errors"]] == [("token", code)]


def test_chooses_a_new_password_and_closes_the_sessions(
    auth_client: TestClient, account: FakeServices
) -> None:
    auth_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})

    response = auth_client.post(
        "/auth/password-reset/confirm", json={"token": TOKEN, "password": NEW_PASSWORD}
    )

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert account.accounts.users[EMAIL].password_hash == HASH_PREFIX + NEW_PASSWORD
    assert account.sessions.valid() == []
    again = auth_client.post(
        "/auth/password-reset/confirm", json={"token": TOKEN, "password": NEW_PASSWORD}
    )
    assert_problem(again, status=HTTPStatus.BAD_REQUEST, code="invalid-reset-link")


@pytest.mark.usefixtures("account")
def test_refuses_a_weak_password_without_echoing_it(auth_client: TestClient) -> None:
    response = auth_client.post(
        "/auth/password-reset/confirm", json={"token": TOKEN, "password": "lanterne"}
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    [error] = response.json()["errors"]
    assert (error["field"], error["code"]) == ("password", "password_rules")
    assert "lanterne" not in response.text
