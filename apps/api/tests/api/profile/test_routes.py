"""Tests of the profile routes on in-memory doubles: the access token, bodies and problems.

The tests of `tests/api/auth/test_database.py` run them on Postgres.
"""

from datetime import timedelta
from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from fanal.api.auth.cookies import REFRESH_COOKIE_NAME
from tests.api.utils import assert_problem
from tests.application.auth.fakes import HASH_PREFIX, PASSWORD, START, FakeServices, FakeUser

EMAIL = "camille@maisonlumen.fr"
"""Address of the account of the tests."""

NEW_PASSWORD = "Phare2027"  # noqa: S105 (password of the tests)
"""Password that replaces the first one."""

WRONG_PASSWORD = "Wrong2026"  # noqa: S105 (password of the tests)
"""A password that follows the rules but is not the one of the account."""


@pytest.fixture
def user(fakes: FakeServices) -> FakeUser:
    """Account of Camille Roux."""
    return fakes.accounts.add_user(email=EMAIL)


@pytest.fixture
def headers(auth_client: TestClient, user: FakeUser) -> dict[str, str]:
    """Header of the access token of a session of Camille Roux, opened at the start."""
    body = auth_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD}).json()
    return {"Authorization": f"Bearer {body['access_token']}"}


def test_reads_the_profile(
    auth_client: TestClient, user: FakeUser, headers: dict[str, str]
) -> None:
    response = auth_client.get("/me", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "id": str(user.id),
        "email": EMAIL,
        "name": "Camille Roux",
        "time_zone": "Europe/Paris",
        "password_changed_at": "2026-09-04T09:00:00Z",
        "has_password": True,
        "session_started_at": START.isoformat().replace("+00:00", "Z"),
        "is_demo": False,
    }


def test_tells_that_an_account_has_no_password(
    auth_client: TestClient, user: FakeUser, headers: dict[str, str]
) -> None:
    user.password_hash = None

    response = auth_client.get("/me", headers=headers)

    assert response.json()["has_password"] is False


@pytest.mark.parametrize(
    "authorization", [None, "Bearer", "Bearer not-a-token", "Basic Y2FtaWxsZTpwYXNzd29yZA=="]
)
def test_refuses_a_call_without_a_valid_access_token(
    auth_client: TestClient, authorization: str | None
) -> None:
    headers = {} if authorization is None else {"Authorization": authorization}

    response = auth_client.get("/me", headers=headers)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")
    assert response.headers["www-authenticate"] == "Bearer"
    assert REFRESH_COOKIE_NAME not in response.headers.get("set-cookie", "")


def test_refuses_an_expired_access_token(
    auth_client: TestClient, fakes: FakeServices, headers: dict[str, str]
) -> None:
    fakes.clock.advance(timedelta(minutes=15))

    response = auth_client.get("/me", headers=headers)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_refuses_a_token_of_a_deleted_account(
    auth_client: TestClient, fakes: FakeServices, headers: dict[str, str]
) -> None:
    fakes.accounts.users.clear()

    response = auth_client.get("/me", headers=headers)

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_changes_the_profile(
    auth_client: TestClient, user: FakeUser, headers: dict[str, str]
) -> None:
    response = auth_client.patch(
        "/me",
        headers=headers,
        json={"name": " Camille Roux-Martin ", "email": "Camille@Lumen.fr", "time_zone": None},
    )

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert (body["name"], body["email"], body["time_zone"]) == (
        "Camille Roux-Martin",
        "camille@lumen.fr",
        "Europe/Paris",
    )
    assert (user.name, user.email) == ("Camille Roux-Martin", "camille@lumen.fr")


@pytest.mark.parametrize(
    ("body", "field", "code"),
    [
        ({"name": "   "}, "name", "blank_name"),
        ({"name": "x" * 121}, "name", "string_too_long"),
        ({"email": "camille@lumen"}, "email", "incomplete_email"),
        ({"time_zone": "Europe/Lumen"}, "time_zone", "unknown_time_zone"),
        ({"time_zone": "x" * 65}, "time_zone", "string_too_long"),
    ],
)
def test_refuses_a_value_that_breaks_a_rule(
    auth_client: TestClient,
    user: FakeUser,
    headers: dict[str, str],
    body: dict[str, object],
    field: str,
    code: str,
) -> None:
    response = auth_client.patch("/me", headers=headers, json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(e["field"], e["code"]) for e in response.json()["errors"]] == [(field, code)]
    assert (user.name, user.email, user.time_zone) == ("Camille Roux", EMAIL, "Europe/Paris")


def test_refuses_the_address_of_another_account(
    auth_client: TestClient, fakes: FakeServices, headers: dict[str, str]
) -> None:
    fakes.accounts.add_user(email="hugo@maisonlumen.fr")

    response = auth_client.patch("/me", headers=headers, json={"email": "hugo@maisonlumen.fr"})

    assert_problem(response, status=HTTPStatus.CONFLICT, code="email-taken")


def test_changes_the_password_and_keeps_the_session_of_the_call(
    auth_client: TestClient, fakes: FakeServices, user: FakeUser, headers: dict[str, str]
) -> None:
    auth_client.post("/auth/login", json={"email": EMAIL, "password": PASSWORD})

    response = auth_client.post(
        "/me/password",
        headers=headers,
        json={"current_password": PASSWORD, "new_password": NEW_PASSWORD},
    )

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert user.password_hash == HASH_PREFIX + NEW_PASSWORD
    [kept] = fakes.sessions.valid()
    assert kept is fakes.sessions.sessions[0]


def test_names_a_wrong_current_password(
    auth_client: TestClient, user: FakeUser, headers: dict[str, str]
) -> None:
    response = auth_client.post(
        "/me/password",
        headers=headers,
        json={"current_password": WRONG_PASSWORD, "new_password": NEW_PASSWORD},
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(e["field"], e["code"]) for e in response.json()["errors"]] == [
        ("current_password", "wrong_password")
    ]
    assert WRONG_PASSWORD not in response.text
    assert user.password_hash == HASH_PREFIX + PASSWORD


@pytest.mark.parametrize(
    "body",
    [{"new_password": NEW_PASSWORD}, {"current_password": None, "new_password": NEW_PASSWORD}],
)
def test_names_a_missing_current_password(
    auth_client: TestClient, user: FakeUser, headers: dict[str, str], body: dict[str, str | None]
) -> None:
    response = auth_client.post("/me/password", headers=headers, json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [(e["field"], e["code"]) for e in response.json()["errors"]] == [
        ("current_password", "missing")
    ]
    assert user.password_hash == HASH_PREFIX + PASSWORD


def test_lets_an_account_without_password_choose_one_then_sign_in_with_it(
    auth_client: TestClient, fakes: FakeServices, user: FakeUser, headers: dict[str, str]
) -> None:
    user.password_hash = None

    response = auth_client.post(
        "/me/password", headers=headers, json={"new_password": NEW_PASSWORD}
    )

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert auth_client.get("/me", headers=headers).json()["has_password"] is True
    login = auth_client.post("/auth/login", json={"email": EMAIL, "password": NEW_PASSWORD})
    assert login.status_code == HTTPStatus.OK
    assert login.json()["user"]["has_password"] is True


def test_refuses_an_empty_current_password(
    auth_client: TestClient, user: FakeUser, headers: dict[str, str]
) -> None:
    user.password_hash = None

    response = auth_client.post(
        "/me/password", headers=headers, json={"current_password": "", "new_password": NEW_PASSWORD}
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [e["field"] for e in response.json()["errors"]] == ["current_password"]
    assert user.password_hash is None


def test_refuses_a_new_password_that_breaks_the_rules(
    auth_client: TestClient, headers: dict[str, str]
) -> None:
    response = auth_client.post(
        "/me/password",
        headers=headers,
        json={"current_password": PASSWORD, "new_password": "phare"},
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [e["field"] for e in response.json()["errors"]] == ["new_password"]


def test_asks_to_wait_after_five_wrong_passwords(
    auth_client: TestClient, headers: dict[str, str]
) -> None:
    body = {"current_password": WRONG_PASSWORD, "new_password": NEW_PASSWORD}
    for _ in range(5):
        auth_client.post("/me/password", headers=headers, json=body)

    response = auth_client.post(
        "/me/password",
        headers=headers,
        json={"current_password": PASSWORD, "new_password": NEW_PASSWORD},
    )

    assert_problem(response, status=HTTPStatus.TOO_MANY_REQUESTS, code="too-many-attempts")


def test_documents_the_access_token_of_the_profile_routes(auth_client: TestClient) -> None:
    document = auth_client.get("/openapi.json").json()

    scheme = document["components"]["securitySchemes"]["accessToken"]
    assert (scheme["type"], scheme["scheme"]) == ("http", "bearer")
    for method, path in (("get", "/me"), ("patch", "/me"), ("post", "/me/password")):
        assert document["paths"][path][method]["security"] == [{"accessToken": []}]
