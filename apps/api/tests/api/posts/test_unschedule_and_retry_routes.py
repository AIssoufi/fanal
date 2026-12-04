"""Tests of the routes that send a post back to the drafts or send a failed post again, on
in-memory doubles.

The tests of `tests/api/posts/test_database.py` run them on Postgres.
"""

from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.workspaces import Role
from tests.api.posts.utils import PLANNED_AT, headers_of, member_headers, utc_text
from tests.api.utils import assert_problem
from tests.application.auth.fakes import FakeServices, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, FakeSocialAccount

ROUTES = ["unschedule", "retry"]
"""Both routes that take a sent post back."""

STARTING_STATUS = {"unschedule": PostStatus.SCHEDULED, "retry": PostStatus.FAILED}
"""Status of the post that each route takes."""


@pytest.fixture
def failed(draft: FakePost, tiktok: FakeSocialAccount) -> FakePost:
    """The draft of Camille, failed on TikTok."""
    draft.status = PostStatus.FAILED
    draft.target_statuses = {tiktok.id: TargetStatus.FAILED}
    return draft


def test_sends_a_scheduled_post_back_to_the_drafts(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    draft.status = PostStatus.SCHEDULED

    response = client.post(f"/posts/{draft.id}/unschedule", headers=headers)

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert (body["status"], body["scheduled_at"]) == ("draft", utc_text(PLANNED_AT))
    assert draft.status is PostStatus.DRAFT


def test_takes_a_failed_post_back_to_the_drafts(
    client: TestClient, headers: dict[str, str], failed: FakePost
) -> None:
    response = client.post(f"/posts/{failed.id}/unschedule", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "draft"
    assert [target["status"] for target in response.json()["targets"]] == ["pending"]


def test_sends_a_failed_post_again(
    client: TestClient, headers: dict[str, str], failed: FakePost
) -> None:
    response = client.post(f"/posts/{failed.id}/retry", headers=headers)

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert (body["status"], body["scheduled_at"]) == ("scheduled", utc_text(PLANNED_AT))
    assert [target["status"] for target in body["targets"]] == ["pending"]


@pytest.mark.parametrize(
    ("route", "status"),
    [
        *[("unschedule", status) for status in (PostStatus.DRAFT, PostStatus.PUBLISHED)],
        *[("retry", status) for status in (PostStatus.DRAFT, PostStatus.SCHEDULED)],
    ],
)
def test_refuses_a_post_of_another_status(
    client: TestClient,
    headers: dict[str, str],
    draft: FakePost,
    route: str,
    status: PostStatus,
) -> None:
    draft.status = status

    response = client.post(f"/posts/{draft.id}/{route}", headers=headers)

    code = "post-not-unschedulable" if route == "unschedule" else "post-not-retryable"
    assert_problem(response, status=HTTPStatus.CONFLICT, code=code)
    assert status.value in response.json()["detail"]
    assert draft.status is status


def test_retrying_refuses_a_post_without_a_failed_account_left(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    draft.status = PostStatus.FAILED

    response = client.post(f"/posts/{draft.id}/retry", headers=headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="post-not-retryable")
    assert response.json()["detail"] == "The post has no failed account left to send it to again."


@pytest.mark.parametrize("route", ROUTES)
def test_refuses_a_viewer(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    failed: FakePost,
    route: str,
) -> None:
    failed.status = STARTING_STATUS[route]
    headers = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    response = client.post(f"/posts/{failed.id}/{route}", headers=headers)

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert failed.status is STARTING_STATUS[route]


@pytest.mark.parametrize("route", ROUTES)
def test_hides_a_post_of_another_workspace(
    client: TestClient, fakes: FakeServices, failed: FakePost, route: str
) -> None:
    failed.status = STARTING_STATUS[route]
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.post(f"/posts/{failed.id}/{route}", headers=headers_of(fakes, other))

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert failed.status is STARTING_STATUS[route]


@pytest.mark.parametrize("route", ROUTES)
def test_refuses_a_malformed_id(client: TestClient, headers: dict[str, str], route: str) -> None:
    response = client.post(f"/posts/demain/{route}", headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


@pytest.mark.parametrize("route", ROUTES)
def test_needs_an_access_token(client: TestClient, failed: FakePost, route: str) -> None:
    response = client.post(f"/posts/{failed.id}/{route}")

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")
