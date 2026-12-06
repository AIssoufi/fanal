"""Tests of the routes that read one post, schedule it or publish it now, and of the repetition
of the bodies, on in-memory doubles.

The tests of `tests/api/posts/test_database.py` run them on Postgres.
"""

import uuid
from datetime import datetime, timedelta
from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from fanal.domain.networks import TEXT_LIMITS
from fanal.domain.posts import PostStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.api.posts.utils import PLANNED_AT, headers_of, member_headers, utc_text
from tests.api.utils import assert_problem
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, workspace_of

SENDING_ROUTES = ["schedule", "publish-now"]
"""Both routes that send a draft out."""

NOT_SCHEDULABLE = [status for status in PostStatus if status is not PostStatus.DRAFT]
"""Statuses of the posts that cannot go out this way."""


def test_reads_a_post(client: TestClient, headers: dict[str, str], draft: FakePost) -> None:
    response = client.get(f"/posts/{draft.id}", headers=headers)

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert body["id"] == str(draft.id)
    assert body["thread"] == ["Étape 2"]
    assert body["scheduled_at"] == utc_text(PLANNED_AT)
    assert body["repeat_rule"] is None
    assert [target["network"] for target in body["targets"]] == ["tiktok"]


def test_a_viewer_reads_a_post(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
) -> None:
    headers = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    assert client.get(f"/posts/{draft.id}", headers=headers).status_code == HTTPStatus.OK


def test_hides_a_post_of_another_workspace(
    client: TestClient, fakes: FakeServices, draft: FakePost
) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.get(f"/posts/{draft.id}", headers=headers_of(fakes, other))

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")


def test_reading_refuses_an_unknown_id(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get(f"/posts/{uuid.uuid4()}", headers=headers)

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")


@pytest.mark.parametrize("post_id", ["pas-un-uuid", "123"])
def test_reading_refuses_a_malformed_id(
    client: TestClient, headers: dict[str, str], post_id: str
) -> None:
    response = client.get(f"/posts/{post_id}", headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_reading_needs_an_access_token(client: TestClient, draft: FakePost) -> None:
    response = client.get(f"/posts/{draft.id}")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_schedules_a_draft_for_its_planned_date(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    response = client.post(f"/posts/{draft.id}/schedule", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "scheduled"
    assert response.json()["scheduled_at"] == utc_text(PLANNED_AT)


def test_publishes_a_draft_now(
    client: TestClient, headers: dict[str, str], fakes: FakeServices, draft: FakePost
) -> None:
    fakes.clock.advance(timedelta(minutes=3))

    response = client.post(f"/posts/{draft.id}/publish-now", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "scheduled"
    assert response.json()["scheduled_at"] == utc_text(START + timedelta(minutes=3))


@pytest.mark.parametrize("route", SENDING_ROUTES)
def test_sending_refuses_a_viewer(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
    route: str,
) -> None:
    headers = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    response = client.post(f"/posts/{draft.id}/{route}", headers=headers)

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert draft.status is PostStatus.DRAFT


@pytest.mark.parametrize("route", SENDING_ROUTES)
@pytest.mark.parametrize("status", NOT_SCHEDULABLE)
def test_sending_refuses_a_post_that_is_not_a_draft(
    client: TestClient,
    headers: dict[str, str],
    draft: FakePost,
    route: str,
    status: PostStatus,
) -> None:
    draft.status = status

    response = client.post(f"/posts/{draft.id}/{route}", headers=headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="post-not-schedulable")
    assert status.value in response.json()["detail"]


@pytest.mark.parametrize("route", SENDING_ROUTES)
def test_sending_hides_a_post_of_another_workspace(
    client: TestClient, fakes: FakeServices, draft: FakePost, route: str
) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.post(f"/posts/{draft.id}/{route}", headers=headers_of(fakes, other))

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert draft.status is PostStatus.DRAFT


@pytest.mark.parametrize("route", SENDING_ROUTES)
def test_sending_tells_each_missing_value(
    client: TestClient, headers: dict[str, str], draft: FakePost, route: str
) -> None:
    draft.body = " "
    draft.account_ids = []

    response = client.post(f"/posts/{draft.id}/{route}", headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    issues = [(issue["field"], issue["code"]) for issue in response.json()["errors"]]
    assert issues == [("body", "no_text"), ("account_ids", "no_account")]
    assert draft.status is PostStatus.DRAFT


@pytest.mark.parametrize("route", SENDING_ROUTES)
def test_sending_tells_the_messages_too_long_for_a_network(
    client: TestClient,
    headers: dict[str, str],
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
    route: str,
) -> None:
    x = post_fakes.posts.add_account(workspace_id=workspace_of(camille), network=Network.X)
    draft.account_ids.append(x.id)
    draft.body = "a" * (TEXT_LIMITS[Network.X] + 2)
    draft.thread = ["Étape 2", "b" * (TEXT_LIMITS[Network.TIKTOK] + 1)]

    response = client.post(f"/posts/{draft.id}/{route}", headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    errors = response.json()["errors"]
    assert [(issue["field"], issue["code"]) for issue in errors] == [
        ("body", "too_long"),
        ("thread.1", "too_long"),
        ("thread.1", "too_long"),
    ]
    assert errors[0]["message"] == "The text is 2 characters longer than the 280 that x allows."
    assert [(issue["network"], issue["excess"]) for issue in errors] == [
        ("x", 2),
        ("tiktok", 1),
        ("x", TEXT_LIMITS[Network.TIKTOK] + 1 - TEXT_LIMITS[Network.X]),
    ]


@pytest.mark.parametrize(
    ("scheduled_at", "code"), [(None, "no_date"), (START - timedelta(hours=1), "past_date")]
)
def test_scheduling_tells_a_missing_or_past_date(
    client: TestClient,
    headers: dict[str, str],
    draft: FakePost,
    scheduled_at: datetime | None,
    code: str,
) -> None:
    draft.scheduled_at = scheduled_at

    response = client.post(f"/posts/{draft.id}/schedule", headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    issues = [(issue["field"], issue["code"]) for issue in response.json()["errors"]]
    assert issues == [("scheduled_at", code)]
    assert draft.status is PostStatus.DRAFT


@pytest.mark.parametrize("route", SENDING_ROUTES)
def test_sending_needs_an_access_token(client: TestClient, draft: FakePost, route: str) -> None:
    response = client.post(f"/posts/{draft.id}/{route}")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_writes_a_draft_repeated_each_day(client: TestClient, headers: dict[str, str]) -> None:
    response = client.post(
        "/posts", json={"body": "Ouvert ce matin.", "repeat_rule": "daily"}, headers=headers
    )

    assert response.status_code == HTTPStatus.CREATED
    assert response.json()["repeat_rule"] == "daily"
    assert response.json()["status"] == "draft"


@pytest.mark.parametrize("repeat_rule", ["weekly", "", 1])
def test_refuses_an_unknown_repetition(
    client: TestClient, headers: dict[str, str], repeat_rule: object
) -> None:
    response = client.post(
        "/posts", json={"body": "Ouvert.", "repeat_rule": repeat_rule}, headers=headers
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert [issue["field"] for issue in response.json()["errors"]] == ["repeat_rule"]


def test_sets_keeps_then_clears_the_repetition(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    repeated = client.patch(f"/posts/{draft.id}", json={"repeat_rule": "daily"}, headers=headers)
    kept = client.patch(f"/posts/{draft.id}", json={"body": "Autre texte."}, headers=headers)
    cleared = client.patch(f"/posts/{draft.id}", json={"repeat_rule": None}, headers=headers)

    assert repeated.json()["repeat_rule"] == "daily"
    assert kept.json()["repeat_rule"] == "daily"
    assert cleared.json()["repeat_rule"] is None


@pytest.mark.parametrize("route", ["schedule", "publish-now"])
def test_sending_tells_the_images_without_description(
    client: TestClient,
    headers: dict[str, str],
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
    route: str,
) -> None:
    workspace_id = workspace_of(camille)
    draft.media_ids = [
        post_fakes.posts.add_media(workspace_id=workspace_id, mime_type="video/mp4").id,
        post_fakes.posts.add_media(workspace_id=workspace_id).id,
    ]

    response = client.post(f"/posts/{draft.id}/{route}", headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert response.json()["errors"] == [
        {
            "field": "media.1",
            "code": "no_alt_text",
            "message": "An image of the post has no description for the people who cannot see it.",
        }
    ]
    assert draft.status is PostStatus.DRAFT
