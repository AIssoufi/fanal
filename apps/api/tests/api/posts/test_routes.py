"""Tests of the routes of the posts on in-memory doubles: the access token, the bodies, the
filters and the problems.

The tests of `tests/api/posts/test_database.py` run them on Postgres.
"""

import uuid
from datetime import timedelta
from http import HTTPStatus
from typing import Any

import pytest
from fastapi.testclient import TestClient

from fanal.api.posts.schemas import ACCOUNT_IDS_MAX_COUNT, QUERY_MAX_LENGTH
from fanal.domain.media import POST_MEDIA_MAX_COUNT
from fanal.domain.posts import BODY_MAX_LENGTH, THREAD_MAX_COUNT, TITLE_MAX_LENGTH, PostStatus
from fanal.domain.social_accounts import Network
from fanal.domain.workspaces import Role
from tests.api.posts.utils import LATER, PLANNED_AT, headers_of, member_headers, utc_text
from tests.api.utils import BASE_URL, assert_problem
from tests.application.auth.fakes import START, FakeServices, FakeUser
from tests.application.posts.fakes import (
    FakePost,
    FakePostServices,
    FakeSocialAccount,
    workspace_of,
)


def test_lists_the_posts_with_their_thread_and_accounts(
    client: TestClient,
    headers: dict[str, str],
    camille: FakeUser,
    tiktok: FakeSocialAccount,
    draft: FakePost,
) -> None:
    response = client.get("/posts", headers=headers)

    assert response.status_code == HTTPStatus.OK
    assert response.json() == {
        "items": [
            {
                "id": str(draft.id),
                "title": "Live depuis l’atelier",
                "body": "Rendez-vous jeudi à 17 h 30.",
                "status": "draft",
                "scheduled_at": utc_text(PLANNED_AT),
                "repeat_rule": None,
                "author": {"id": str(camille.id), "name": "Camille Roux"},
                "thread": ["Étape 2"],
                "targets": [
                    {
                        "account_id": str(tiktok.id),
                        "network": "tiktok",
                        "display_name": "Maison Lumen",
                        "handle": "@maisonlumen",
                        "status": "pending",
                        "published_at": None,
                        "network_answer": None,
                        "attempts": 0,
                        "first_attempt_at": None,
                        "last_attempt_at": None,
                    }
                ],
                "media": [],
                "move": {"allowed": True, "reason": None},
                "created_at": utc_text(START),
                "updated_at": utc_text(START),
            }
        ]
    }


def test_applies_the_filters_of_the_query(
    client: TestClient, headers: dict[str, str], post_fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    x = post_fakes.posts.add_account(workspace_id=workspace_id, network=Network.X)
    for title, status, planned in [
        ("Fil plus tard", PostStatus.DRAFT, PLANNED_AT + timedelta(days=2)),
        ("Fil demain", PostStatus.CHANGES_REQUESTED, PLANNED_AT),
        ("Fil programmé", PostStatus.SCHEDULED, PLANNED_AT),
        ("Autre", PostStatus.DRAFT, PLANNED_AT),
    ]:
        post_fakes.posts.add_post(
            workspace_id=workspace_id,
            title=title,
            status=status,
            scheduled_at=planned,
            accounts=[x],
            updated_at=START,
        )

    response = client.get(
        "/posts",
        params={
            "status": ["draft", "changes_requested"],
            "network": "x",
            "q": "  FIL ",
            "sort": "scheduled",
        },
        headers=headers,
    )

    assert response.status_code == HTTPStatus.OK
    assert [post["title"] for post in response.json()["items"]] == ["Fil demain", "Fil plus tard"]


def test_lists_nothing_for_a_workspace_without_post(
    client: TestClient, headers: dict[str, str]
) -> None:
    response = client.get("/posts", params={"status": "draft"}, headers=headers)

    assert response.json() == {"items": []}


@pytest.mark.parametrize(
    "params",
    [
        {"status": "deleted"},
        {"network": "instagram"},
        {"sort": "title"},
        {"q": "a" * (QUERY_MAX_LENGTH + 1)},
    ],
)
def test_refuses_unknown_filters(
    client: TestClient, headers: dict[str, str], params: dict[str, str]
) -> None:
    response = client.get("/posts", params=params, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_accepts_the_longest_search(client: TestClient, headers: dict[str, str]) -> None:
    response = client.get("/posts", params={"q": "a" * QUERY_MAX_LENGTH}, headers=headers)

    assert response.status_code == HTTPStatus.OK


@pytest.mark.parametrize(
    ("method", "route"),
    [
        ("GET", "/posts"),
        ("POST", "/posts"),
        ("PATCH", f"/posts/{uuid.uuid4()}"),
        ("DELETE", f"/posts/{uuid.uuid4()}"),
    ],
)
def test_refuses_a_call_without_access_token(client: TestClient, method: str, route: str) -> None:
    response = client.request(method, route, json={})

    assert_problem(response, status=HTTPStatus.UNAUTHORIZED, code="invalid-access-token")


def test_refuses_a_user_without_workspace(client: TestClient, fakes: FakeServices) -> None:
    alone = fakes.accounts.add_user(email="seul@exemple.fr", workspace=None)

    response = client.get("/posts", headers=headers_of(fakes, alone))

    assert_problem(response, status=HTTPStatus.FORBIDDEN, code="no-workspace")


def test_writes_a_draft(
    client: TestClient,
    headers: dict[str, str],
    post_fakes: FakePostServices,
    camille: FakeUser,
    tiktok: FakeSocialAccount,
) -> None:
    response = client.post(
        "/posts",
        json={
            "title": "  Live depuis l’atelier ",
            "body": "Rendez-vous jeudi.",
            "scheduled_at": "2026-12-04T17:30:00+01:00",
            "account_ids": [str(tiktok.id), str(tiktok.id)],
            "thread": ["Étape 2", " ", "Étape 3"],
        },
        headers=headers,
    )

    assert response.status_code == HTTPStatus.CREATED
    body = response.json()
    assert (body["title"], body["status"], body["scheduled_at"]) == (
        "Live depuis l’atelier",
        "draft",
        "2026-12-04T16:30:00Z",
    )
    assert body["author"] == {"id": str(camille.id), "name": "Camille Roux"}
    assert [target["account_id"] for target in body["targets"]] == [str(tiktok.id)]
    assert body["thread"] == ["Étape 2", "Étape 3"]
    assert post_fakes.posts.by_id(uuid.UUID(body["id"])) is not None


def test_writes_an_empty_draft(client: TestClient, headers: dict[str, str]) -> None:
    response = client.post("/posts", json={}, headers=headers)

    assert response.status_code == HTTPStatus.CREATED
    body = response.json()
    assert (body["title"], body["body"], body["scheduled_at"], body["targets"]) == (
        None,
        "",
        None,
        [],
    )
    assert body["thread"] == []


@pytest.mark.parametrize(
    ("values", "field"),
    [
        ({"title": "a" * (TITLE_MAX_LENGTH + 1)}, "title"),
        ({"body": "a" * (BODY_MAX_LENGTH + 1)}, "body"),
        ({"body": None}, "body"),
        ({"scheduled_at": "2026-12-04T17:30:00"}, "scheduled_at"),
        ({"scheduled_at": "demain"}, "scheduled_at"),
        ({"account_ids": ["pas-un-id"]}, "account_ids.0"),
        ({"account_ids": [str(uuid.uuid4())] * (ACCOUNT_IDS_MAX_COUNT + 1)}, "account_ids"),
        ({"thread": ["Étape"] * (THREAD_MAX_COUNT + 1)}, "thread"),
        ({"thread": ["Étape", "a" * (BODY_MAX_LENGTH + 1)]}, "thread.1"),
        ({"thread": ["Étape", None]}, "thread.1"),
        ({"thread": "Étape 2"}, "thread"),
        ({"thread": None}, "thread"),
        ({"media_ids": [str(uuid.uuid4())] * (POST_MEDIA_MAX_COUNT + 1)}, "media_ids"),
        ({"media_ids": ["pas-un-id"]}, "media_ids.0"),
        ({"media_ids": None}, "media_ids"),
    ],
)
def test_refuses_values_that_break_the_rules(
    client: TestClient, headers: dict[str, str], values: dict[str, Any], field: str
) -> None:
    response = client.post("/posts", json=values, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert field in [issue["field"] for issue in response.json()["errors"]]


def test_accepts_the_longest_thread(client: TestClient, headers: dict[str, str]) -> None:
    thread = ["a" * BODY_MAX_LENGTH] * THREAD_MAX_COUNT

    response = client.post("/posts", json={"thread": thread}, headers=headers)

    assert response.status_code == HTTPStatus.CREATED
    assert len(response.json()["thread"]) == THREAD_MAX_COUNT


def test_accepts_the_longest_title_once_trimmed(
    client: TestClient, headers: dict[str, str]
) -> None:
    title = "a" * TITLE_MAX_LENGTH

    response = client.post("/posts", json={"title": f"  {title}  "}, headers=headers)

    assert response.status_code == HTTPStatus.CREATED
    assert response.json()["title"] == title


def test_refuses_the_accounts_of_another_workspace(
    client: TestClient, headers: dict[str, str], post_fakes: FakePostServices, fakes: FakeServices
) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")
    theirs = post_fakes.posts.add_account(workspace_id=workspace_of(other), network=Network.X)

    response = client.post("/posts", json={"account_ids": [str(theirs.id)]}, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert response.json()["errors"][0]["field"] == "account_ids"
    assert response.json()["errors"][0]["code"] == "unknown_account"
    assert post_fakes.posts.posts == []


def test_refuses_the_changes_of_a_viewer(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
) -> None:
    viewer = member_headers(fakes, post_fakes, owner=camille, role=Role.VIEWER)

    created = client.post("/posts", json={}, headers=viewer)
    changed = client.patch(f"/posts/{draft.id}", json={"body": "Non."}, headers=viewer)
    deleted = client.delete(f"/posts/{draft.id}", headers=viewer)
    listed = client.get("/posts", headers=viewer)

    for response in (created, changed, deleted):
        assert_problem(response, status=HTTPStatus.FORBIDDEN, code="role-not-allowed")
    assert listed.status_code == HTTPStatus.OK
    assert len(listed.json()["items"]) == 1


def test_changes_the_values_given_and_keeps_the_others(
    client: TestClient, headers: dict[str, str], fakes: FakeServices, draft: FakePost
) -> None:
    fakes.clock.advance(LATER)

    response = client.patch(
        f"/posts/{draft.id}", json={"body": "Nouveau texte.", "account_ids": None}, headers=headers
    )

    assert response.status_code == HTTPStatus.OK
    body = response.json()
    assert (body["title"], body["body"], body["scheduled_at"]) == (
        "Live depuis l’atelier",
        "Nouveau texte.",
        utc_text(PLANNED_AT),
    )
    assert len(body["targets"]) == 1
    assert body["thread"] == ["Étape 2"]
    assert body["updated_at"] == utc_text(START + LATER)


def test_clears_the_title_and_the_date_set_to_null(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    response = client.patch(
        f"/posts/{draft.id}",
        json={
            "title": None,
            "scheduled_at": None,
            "body": None,
            "account_ids": [],
            "thread": None,
        },
        headers=headers,
    )

    body = response.json()
    assert body["thread"] == ["Étape 2"]
    assert (body["title"], body["scheduled_at"], body["body"], body["targets"]) == (
        None,
        None,
        "Rendez-vous jeudi à 17 h 30.",
        [],
    )


def test_replaces_then_removes_the_thread(
    client: TestClient, headers: dict[str, str], draft: FakePost
) -> None:
    replaced = client.patch(
        f"/posts/{draft.id}", json={"thread": ["Réponse 2", "Réponse 1"]}, headers=headers
    )
    removed = client.patch(f"/posts/{draft.id}", json={"thread": []}, headers=headers)

    assert replaced.json()["thread"] == ["Réponse 2", "Réponse 1"]
    assert removed.status_code == HTTPStatus.OK
    assert removed.json()["thread"] == []


@pytest.mark.parametrize("method", ["PATCH", "DELETE"])
def test_hides_the_posts_of_another_workspace(
    client: TestClient, fakes: FakeServices, draft: FakePost, method: str
) -> None:
    other = fakes.accounts.add_user(email="ines@atelier-morel.fr", workspace="Atelier Morel")

    response = client.request(
        method, f"/posts/{draft.id}", json={"body": "Piraté."}, headers=headers_of(fakes, other)
    )

    assert_problem(response, status=HTTPStatus.NOT_FOUND, code="post-not-found")
    assert draft.body != "Piraté."


@pytest.mark.parametrize("method", ["PATCH", "DELETE"])
def test_refuses_a_scheduled_post(
    client: TestClient,
    headers: dict[str, str],
    post_fakes: FakePostServices,
    draft: FakePost,
    method: str,
) -> None:
    draft.status = PostStatus.SCHEDULED

    response = client.request(method, f"/posts/{draft.id}", json={}, headers=headers)

    assert_problem(response, status=HTTPStatus.CONFLICT, code="post-not-editable")
    assert post_fakes.posts.posts == [draft]


@pytest.mark.parametrize("method", ["PATCH", "DELETE"])
def test_refuses_an_id_that_is_not_one(
    client: TestClient, headers: dict[str, str], method: str
) -> None:
    response = client.request(method, "/posts/not-an-id", json={}, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")


def test_deletes_a_draft(
    client: TestClient,
    fakes: FakeServices,
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
) -> None:
    editor = member_headers(fakes, post_fakes, owner=camille, role=Role.EDITOR)

    response = client.delete(f"/posts/{draft.id}", headers=editor)
    again = client.delete(f"/posts/{draft.id}", headers=editor)

    assert response.status_code == HTTPStatus.NO_CONTENT
    assert response.content == b""
    assert post_fakes.posts.posts == []
    assert_problem(again, status=HTTPStatus.NOT_FOUND, code="post-not-found")


def test_writes_a_draft_with_its_media_in_their_order(
    client: TestClient, headers: dict[str, str], post_fakes: FakePostServices, camille: FakeUser
) -> None:
    workspace_id = workspace_of(camille)
    lamp = post_fakes.posts.add_media(workspace_id=workspace_id, alt_text="Suspension allumée")
    oven = post_fakes.posts.add_media(workspace_id=workspace_id, name="Le four")
    media_ids = [str(oven.id), str(lamp.id), str(oven.id)]

    response = client.post("/posts", json={"media_ids": media_ids}, headers=headers)

    assert response.status_code == HTTPStatus.CREATED
    assert response.json()["media"] == [
        {
            "id": str(oven.id),
            "name": "Le four",
            "kind": "image",
            "mime_type": "image/jpeg",
            "size": 2_457_600,
            "alt_text": None,
            "url": f"{BASE_URL}/media/files/{oven.key}",
            "created_at": utc_text(START),
        },
        {
            "id": str(lamp.id),
            "name": "Suspension Opaline",
            "kind": "image",
            "mime_type": "image/jpeg",
            "size": 2_457_600,
            "alt_text": "Suspension allumée",
            "url": f"{BASE_URL}/media/files/{lamp.key}",
            "created_at": utc_text(START),
        },
    ]


def test_accepts_the_most_media(
    client: TestClient, headers: dict[str, str], post_fakes: FakePostServices, camille: FakeUser
) -> None:
    media_ids = [
        str(post_fakes.posts.add_media(workspace_id=workspace_of(camille)).id)
        for _ in range(POST_MEDIA_MAX_COUNT)
    ]

    response = client.post("/posts", json={"media_ids": media_ids}, headers=headers)

    assert [media["id"] for media in response.json()["media"]] == media_ids


def test_refuses_the_media_of_another_workspace(
    client: TestClient, headers: dict[str, str], post_fakes: FakePostServices
) -> None:
    theirs = post_fakes.posts.add_media(workspace_id=uuid.uuid4())

    response = client.post("/posts", json={"media_ids": [str(theirs.id)]}, headers=headers)

    assert_problem(response, status=HTTPStatus.UNPROCESSABLE_CONTENT, code="invalid-request")
    assert response.json()["errors"][0]["field"] == "media_ids"
    assert response.json()["errors"][0]["code"] == "unknown_media"
    assert post_fakes.posts.posts == []


def test_replaces_keeps_then_removes_the_media(
    client: TestClient,
    headers: dict[str, str],
    post_fakes: FakePostServices,
    camille: FakeUser,
    draft: FakePost,
) -> None:
    lamp = post_fakes.posts.add_media(workspace_id=workspace_of(camille))
    oven = post_fakes.posts.add_media(workspace_id=workspace_of(camille), name="Le four")

    replaced = client.patch(
        f"/posts/{draft.id}", json={"media_ids": [str(oven.id), str(lamp.id)]}, headers=headers
    )
    kept = client.patch(f"/posts/{draft.id}", json={"media_ids": None}, headers=headers)
    removed = client.patch(f"/posts/{draft.id}", json={"media_ids": []}, headers=headers)

    assert [media["name"] for media in replaced.json()["media"]] == [
        "Le four",
        "Suspension Opaline",
    ]
    assert [media["name"] for media in kept.json()["media"]] == ["Le four", "Suspension Opaline"]
    assert removed.status_code == HTTPStatus.OK
    assert removed.json()["media"] == []
