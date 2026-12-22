"""Tests of the route that moves a post to another date, and of what each post tells of its
move, on in-memory doubles."""

from datetime import timedelta
from http import HTTPStatus
from typing import Any

import pytest
from fastapi.testclient import TestClient

from fanal.domain.posts import PostStatus
from fanal.domain.workspaces import Role
from tests.api.posts.utils import PLANNED_AT, headers_of, member_headers, utc_text
from tests.api.utils import assert_problem
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, workspace_of

NEW_DATE = START + timedelta(days=5)
"""Date that the posts of the tests move to."""

BODY = {"scheduled_at": utc_text(NEW_DATE), "seen_scheduled_at": utc_text(PLANNED_AT)}
"""Move of the draft of the tests, from the date that the API gave."""


def test_moves_a_post(client: TestClient, headers: dict[str, str], draft: FakePost) -> None:
    response = client.post(f"/posts/{draft.id}/move", json=BODY, headers=headers)

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert (body["status"], body["scheduled_at"]) == ("draft", utc_text(NEW_DATE))
    assert body["move"] == {"allowed": True, "reason": None}


def test_reads_the_dates_whatever_their_offset(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    def in_paris(utc: Any) -> str:
        return str((utc + timedelta(hours=1)).isoformat()).replace("+00:00", "+01:00")

    response = client.post(
        f"/posts/{draft.id}/move",
        json={"scheduled_at": in_paris(NEW_DATE), "seen_scheduled_at": in_paris(PLANNED_AT)},
        headers=headers,
    )

    assert response.json()["scheduled_at"] == utc_text(NEW_DATE)


@pytest.mark.parametrize(
    ("status", "role", "http_status", "code", "reason"),
    [
        (PostStatus.DRAFT, Role.VIEWER, 403, "role-not-allowed", "role_not_allowed"),
        (PostStatus.PENDING_REVIEW, Role.EDITOR, 403, "post-move-admin-only", "admin_only"),
        (PostStatus.PUBLISHED, Role.EDITOR, 409, "post-already-sent", "published"),
        (PostStatus.FAILED, Role.EDITOR, 409, "post-move-failed-post", "failed"),
    ],
)
def test_refuses_a_move_and_tells_why_beforehand(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
    status: PostStatus,
    role: Role,
    http_status: int,
    code: str,
    reason: str,
) -> None:
    draft.status = status
    headers = member_headers(fakes, post_fakes, owner=camille, role=role)

    read = client.get(f"/posts/{draft.id}", headers=headers)
    response = client.post(f"/posts/{draft.id}/move", json=BODY, headers=headers)

    assert read.json()["move"] == {"allowed": False, "reason": reason}
    assert_problem(response, status=HTTPStatus(http_status), code=code)
    assert (draft.status, draft.scheduled_at) == (status, PLANNED_AT)


def test_refuses_an_approved_post_to_an_editor_under_review(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
) -> None:
    draft.status = PostStatus.SCHEDULED
    hugo = post_fakes.add_member(
        email="hugo@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=Role.EDITOR,
        requires_review=True,
    )
    headers = headers_of(fakes, hugo)

    read = client.get(f"/posts/{draft.id}", headers=headers)
    response = client.post(f"/posts/{draft.id}/move", json=BODY, headers=headers)

    assert read.json()["move"] == {"allowed": False, "reason": "review_required"}
    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="post-move-review-required")
    assert draft.scheduled_at == PLANNED_AT


def test_refuses_a_post_being_sent(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    draft.status, draft.scheduled_at = PostStatus.SCHEDULED, START
    body = {**BODY, "seen_scheduled_at": utc_text(START)}

    read = client.get(f"/posts/{draft.id}", headers=headers)
    response = client.post(f"/posts/{draft.id}/move", json=body, headers=headers)

    assert read.json()["move"] == {"allowed": False, "reason": "being_sent"}
    assert_problem(response, status=HTTPStatus.CONFLICT, code="post-already-sent")


@pytest.mark.parametrize("seen", [None, utc_text(NEW_DATE)])
def test_refuses_a_post_changed_meanwhile(
    client: TestClient, headers: dict[str, str], draft: FakePost, seen: str | None
) -> None:
    body = {**BODY, "seen_scheduled_at": seen}

    response = client.post(f"/posts/{draft.id}/move", json=body, headers=headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="post-changed")
    assert draft.scheduled_at == PLANNED_AT


def test_refuses_a_date_not_ahead(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    body = {**BODY, "scheduled_at": utc_text(START)}

    response = client.post(f"/posts/{draft.id}/move", json=body, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    issues = [(issue["field"], issue["code"]) for issue in response.json()["errors"]]
    assert issues == [("scheduled_at", "past_date")]


@pytest.mark.parametrize(
    "body",
    [
        {},
        {"scheduled_at": utc_text(NEW_DATE)},
        {"seen_scheduled_at": utc_text(PLANNED_AT)},
        {**BODY, "scheduled_at": None},
        {**BODY, "scheduled_at": "demain"},
        {**BODY, "scheduled_at": "2026-12-08T09:00:00"},
        {**BODY, "seen_scheduled_at": "2026-12-08T09:00:00"},
    ],
)
def test_refuses_an_unreadable_move(
    client: TestClient, headers: dict[str, str], draft: FakePost, body: dict[str, Any]
) -> None:
    response = client.post(f"/posts/{draft.id}/move", json=body, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert draft.scheduled_at == PLANNED_AT


def test_hides_the_posts_of_another_workspace(
    client: TestClient, fakes: FakeServices, draft: FakePost
) -> None:
    ines = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.post(f"/posts/{draft.id}/move", json=BODY, headers=headers_of(fakes, ines))

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")


def test_refuses_a_move_without_a_session(client: TestClient, draft: FakePost) -> None:
    response = client.post(f"/posts/{draft.id}/move", json=BODY)

    assert response.status_code == HTTPStatus.UNAUTHORIZED


def test_tells_the_move_of_each_post_of_the_lists(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
) -> None:
    draft.status = PostStatus.PENDING_REVIEW
    editor = member_headers(fakes, post_fakes, owner=camille, role=Role.EDITOR)
    period = {
        "from": utc_text(PLANNED_AT - timedelta(days=1)),
        "to": utc_text(PLANNED_AT + timedelta(days=1)),
    }

    calendar = client.get("/calendar", params=period, headers=editor).json()["items"]
    posts = client.get("/posts", headers=editor).json()["items"]

    refused = {"allowed": False, "reason": "admin_only"}
    assert [post["move"] for post in calendar] == [refused]
    assert [post["move"] for post in posts] == [refused]
