"""Tests of the routes of the reviews: submitting a post, approving it, asking for changes,
cancelling that decision and reading its history, on in-memory doubles.

The tests of `tests/api/posts/test_database.py` run them on Postgres.
"""

import uuid
from http import HTTPStatus

import pytest
from fastapi.testclient import TestClient

from fanal.domain.posts import REVIEW_COMMENT_MAX_LENGTH, PostStatus
from fanal.domain.workspaces import Role
from tests.api.posts.utils import PLANNED_AT, headers_of, member_headers, utc_text
from tests.api.utils import assert_problem
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import FakePost, FakePostServices, workspace_of

COMMENT = "Ajoutez le prix des suspensions."
"""What Camille Roux asks Hugo Martin to change."""


@pytest.fixture
def hugo(post_fakes: FakePostServices, camille: FakeUser) -> FakeUser:
    """Hugo Martin, editor of Maison Lumen whose posts go through a review."""
    return post_fakes.add_member(
        email="hugo@maisonlumen.fr",
        workspace_id=workspace_of(camille),
        role=Role.EDITOR,
        requires_review=True,
    )


@pytest.fixture
def hugo_headers(fakes: FakeServices, hugo: FakeUser) -> dict[str, str]:
    """Header of an access token of Hugo Martin."""
    return headers_of(fakes, hugo)


@pytest.fixture
def pending(post_fakes: FakePostServices, draft: FakePost) -> FakePost:
    """Draft of Camille, waiting for a review."""
    draft.status = PostStatus.PENDING_REVIEW
    return draft


def test_submits_a_post_of_an_editor_whose_posts_go_through_a_review(
    client: TestClient, hugo_headers: dict[str, str], draft: FakePost
) -> None:
    response = client.post(f"/posts/{draft.id}/submit", headers=hugo_headers)

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert body["id"] == str(draft.id)
    assert body["status"] == "pending_review"
    assert body["scheduled_at"] == utc_text(PLANNED_AT)


def test_refuses_a_submission_that_no_review_needs(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    response = client.post(f"/posts/{draft.id}/submit", headers=headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="review-not-required")
    assert draft.status is PostStatus.DRAFT


def test_refuses_to_submit_a_post_that_left_the_drafts(
    client: TestClient, hugo_headers: dict[str, str], pending: FakePost
) -> None:
    response = client.post(f"/posts/{pending.id}/submit", headers=hugo_headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="post-not-submittable")


def test_refuses_to_submit_a_post_without_a_date(
    client: TestClient, hugo_headers: dict[str, str], draft: FakePost
) -> None:
    draft.scheduled_at = None

    response = client.post(f"/posts/{draft.id}/submit", headers=hugo_headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert response.json()["errors"] == [
        {
            "field": "scheduled_at",
            "code": "no_date",
            "message": "The post has no planned date.",
        }
    ]


@pytest.mark.parametrize("route", ["schedule", "publish-now"])
def test_refuses_to_send_out_a_post_of_an_editor_whose_posts_go_through_a_review(
    client: TestClient, hugo_headers: dict[str, str], draft: FakePost, route: str
) -> None:
    response = client.post(f"/posts/{draft.id}/{route}", headers=hugo_headers)

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="review-required")
    assert draft.status is PostStatus.DRAFT


def test_approves_a_submitted_post(
    client: TestClient, headers: dict[str, str], pending: FakePost
) -> None:
    response = client.post(f"/posts/{pending.id}/approve", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "scheduled"


@pytest.mark.parametrize("body", [{}, {"comment": None}, {"comment": "Parfait, merci Hugo."}])
def test_approves_a_submitted_post_with_or_without_a_comment(
    client: TestClient, headers: dict[str, str], pending: FakePost, body: dict[str, object]
) -> None:
    response = client.post(f"/posts/{pending.id}/approve", headers=headers, json=body)

    assert response.status_code == HTTPStatus.OK
    assert pending.events[-1].comment == body.get("comment")


@pytest.mark.parametrize(
    "body", [{"comment": "x" * (REVIEW_COMMENT_MAX_LENGTH + 1)}, {"comment": 3}, ["Parfait"]]
)
def test_refuses_an_approval_with_a_wrong_comment(
    client: TestClient, headers: dict[str, str], pending: FakePost, body: object
) -> None:
    response = client.post(f"/posts/{pending.id}/approve", headers=headers, json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert pending.status is PostStatus.PENDING_REVIEW


def test_sends_a_submitted_post_back_with_a_comment(
    client: TestClient, headers: dict[str, str], pending: FakePost
) -> None:
    response = client.post(
        f"/posts/{pending.id}/request-changes", headers=headers, json={"comment": COMMENT}
    )

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "changes_requested"


@pytest.mark.parametrize("comment", ["", "   "])
def test_refuses_a_request_of_changes_without_a_comment(
    client: TestClient, headers: dict[str, str], pending: FakePost, comment: str
) -> None:
    response = client.post(
        f"/posts/{pending.id}/request-changes", headers=headers, json={"comment": comment}
    )

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert response.json()["errors"] == [
        {"field": "comment", "code": "blank_comment", "message": "Tell the author what to change."}
    ]
    assert pending.status is PostStatus.PENDING_REVIEW


@pytest.mark.parametrize(
    "body",
    [{}, {"comment": None}, {"comment": 42}, {"comment": "x" * 2_001}],
    ids=["missing", "null", "number", "too-long"],
)
def test_refuses_a_request_of_changes_whose_body_breaks_the_rules(
    client: TestClient, headers: dict[str, str], pending: FakePost, body: dict[str, object]
) -> None:
    response = client.post(f"/posts/{pending.id}/request-changes", headers=headers, json=body)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert response.json()["errors"][0]["field"] == "comment"
    assert pending.status is PostStatus.PENDING_REVIEW


def test_accepts_a_comment_of_the_longest_length(
    client: TestClient, headers: dict[str, str], pending: FakePost
) -> None:
    response = client.post(
        f"/posts/{pending.id}/request-changes", headers=headers, json={"comment": "x" * 2_000}
    )

    assert response.status_code == HTTPStatus.OK


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
@pytest.mark.parametrize("route", ["approve", "request-changes"])
def test_refuses_a_review_of_a_member_who_is_not_an_admin(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    pending: FakePost,
    role: Role,
    route: str,
) -> None:
    headers = member_headers(fakes, post_fakes, owner=camille, role=role)

    response = client.post(f"/posts/{pending.id}/{route}", headers=headers, json={"comment": "x"})

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert pending.status is PostStatus.PENDING_REVIEW


@pytest.mark.parametrize("route", ["approve", "request-changes"])
def test_refuses_to_review_a_post_that_waits_for_none(
    client: TestClient, headers: dict[str, str], draft: FakePost, route: str
) -> None:
    response = client.post(f"/posts/{draft.id}/{route}", headers=headers, json={"comment": "x"})

    assert_problem(response, status=HTTPStatus.CONFLICT, code="post-not-pending-review")


@pytest.mark.parametrize("route", ["approve", "request-changes", "cancel-decision", "history"])
def test_hides_a_post_of_another_workspace_from_the_reviews(
    client: TestClient, fakes: FakeServices, pending: FakePost, route: str
) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    method = "GET" if route == "history" else "POST"

    response = client.request(
        method,
        f"/posts/{pending.id}/{route}",
        headers=headers_of(fakes, other),
        json={"comment": "x"},
    )

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")


@pytest.mark.parametrize("route", ["submit", "approve", "request-changes", "cancel-decision"])
def test_reviews_need_a_session(client: TestClient, pending: FakePost, route: str) -> None:
    response = client.post(f"/posts/{pending.id}/{route}", json={"comment": "x"})

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


@pytest.mark.parametrize(
    ("route", "body"), [("approve", None), ("request-changes", {"comment": COMMENT})]
)
def test_cancels_a_decision_which_puts_the_post_back_to_review(
    client: TestClient,
    headers: dict[str, str],
    pending: FakePost,
    route: str,
    body: dict[str, str] | None,
) -> None:
    client.post(f"/posts/{pending.id}/{route}", headers=headers, json=body)

    response = client.post(f"/posts/{pending.id}/cancel-decision", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json()["status"] == "pending_review"
    assert pending.events == []


def test_refuses_to_cancel_without_a_decision(
    client: TestClient, headers: dict[str, str], pending: FakePost
) -> None:
    response = client.post(f"/posts/{pending.id}/cancel-decision", headers=headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="decision-not-cancellable")
    assert response.json()["detail"] == (
        "Only the last decision of an admin, on a post unchanged since and not yet out, can be "
        "cancelled."
    )


def test_refuses_to_cancel_a_decision_twice(
    client: TestClient, headers: dict[str, str], pending: FakePost
) -> None:
    client.post(f"/posts/{pending.id}/approve", headers=headers)
    client.post(f"/posts/{pending.id}/cancel-decision", headers=headers)

    response = client.post(f"/posts/{pending.id}/cancel-decision", headers=headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="decision-not-cancellable")
    assert pending.status is PostStatus.PENDING_REVIEW


@pytest.mark.parametrize("role", [Role.EDITOR, Role.VIEWER])
def test_refuses_a_cancellation_of_a_member_who_is_not_an_admin(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    headers: dict[str, str],
    pending: FakePost,
    role: Role,
) -> None:
    client.post(f"/posts/{pending.id}/approve", headers=headers)
    member = member_headers(fakes, post_fakes, owner=camille, role=role)

    response = client.post(f"/posts/{pending.id}/cancel-decision", headers=member)

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert pending.status is PostStatus.SCHEDULED


@pytest.mark.parametrize(
    ("post_id", "status", "code"),
    [
        (str(uuid.UUID(int=7)), HTTPStatus.NOT_FOUND, "post-not-found"),
        ("pas-un-id", HTTPStatus.UNPROCESSABLE_CONTENT, "invalid-request"),
    ],
)
def test_cancelling_refuses_an_unknown_or_wrong_id(
    client: TestClient, headers: dict[str, str], post_id: str, status: HTTPStatus, code: str
) -> None:
    response = client.post(f"/posts/{post_id}/cancel-decision", headers=headers)

    assert_problem(response, status=status, code=code)


def test_tells_the_history_of_a_post_to_a_viewer(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    hugo: FakeUser,
    hugo_headers: dict[str, str],
    headers: dict[str, str],
    draft: FakePost,
) -> None:
    client.post(f"/posts/{draft.id}/submit", headers=hugo_headers)
    client.post(f"/posts/{draft.id}/request-changes", headers=headers, json={"comment": COMMENT})
    viewer = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    response = client.get(f"/posts/{draft.id}/history", headers=viewer)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "items": [
            {
                "kind": "changes_requested",
                "member": {"id": str(camille.id), "name": "Camille Roux"},
                "at": utc_text(START),
                "comment": COMMENT,
            },
            {
                "kind": "submitted",
                "member": {"id": str(hugo.id), "name": "Hugo Martin"},
                "at": utc_text(START),
                "comment": None,
            },
            {
                "kind": "created",
                "member": {"id": str(camille.id), "name": "Camille Roux"},
                "at": utc_text(START),
                "comment": None,
            },
        ],
        "can_cancel_decision": False,
    }


def test_offers_the_admin_who_decided_to_cancel_their_decision(
    client: TestClient,
    hugo_headers: dict[str, str],
    headers: dict[str, str],
    draft: FakePost,
) -> None:
    client.post(f"/posts/{draft.id}/submit", headers=hugo_headers)
    client.post(f"/posts/{draft.id}/request-changes", headers=headers, json={"comment": COMMENT})

    decided = client.get(f"/posts/{draft.id}/history", headers=headers).json()
    client.post(f"/posts/{draft.id}/cancel-decision", headers=headers)
    cancelled = client.get(f"/posts/{draft.id}/history", headers=headers).json()

    assert decided["can_cancel_decision"] is True
    assert cancelled["can_cancel_decision"] is False
    assert [item["kind"] for item in cancelled["items"]] == ["submitted", "created"]


def test_reading_a_history_refuses_an_unknown_id(
    client: TestClient, headers: dict[str, str]
) -> None:
    response = client.get(f"/posts/{uuid.uuid4()}/history", headers=headers)

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")
