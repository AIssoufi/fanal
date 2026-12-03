"""Tests of what the migrated database enforces by itself: defaults, checks, uniqueness and the
deletions that cascade."""

import uuid

import pytest
from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from fanal.adapters.database.base import Base
from fanal.adapters.database.models import (
    Membership,
    Post,
    PostTarget,
    SocialAccount,
    ThreadItem,
    User,
    Workspace,
)
from fanal.domain.posts import PostStatus, TargetStatus
from fanal.domain.social_accounts import AccountStatus, Network
from fanal.domain.workspaces import Role

pytestmark = pytest.mark.database


def add_workspace(session: Session) -> Workspace:
    """Save the workspace of the demo brand."""
    workspace = Workspace(name="Maison Lumen")
    session.add(workspace)
    session.flush()
    return workspace


def add_user(session: Session, *, email: str = "camille@maisonlumen.fr") -> User:
    """Save a user, Camille Roux by default."""
    user = User(email=email, name="Camille Roux")
    session.add(user)
    session.flush()
    return user


def add_post(session: Session, *, workspace: Workspace, author: User | None = None) -> Post:
    """Save a draft of the workspace."""
    post = Post(workspace_id=workspace.id, author_id=author.id if author else None)
    session.add(post)
    session.flush()
    return post


def add_thread(session: Session, *, post: Post, count: int) -> list[ThreadItem]:
    """Save `count` next messages of a thread, at positions 1 to `count`."""
    items = [
        ThreadItem(
            workspace_id=post.workspace_id, post_id=post.id, position=index, body=f"Suite {index}"
        )
        for index in range(1, count + 1)
    ]
    session.add_all(items)
    session.flush()
    return items


def count_rows(session: Session, model: type[Base]) -> int:
    """Return the number of rows of a table."""
    return session.scalar(select(func.count()).select_from(model)) or 0


def check_deferred_constraints(session: Session) -> None:
    """Check the deferred constraints now, as the end of the transaction would."""
    session.execute(text("SET CONSTRAINTS ALL IMMEDIATE"))


def test_fills_the_defaults_of_a_new_post(session: Session) -> None:
    post = add_post(session, workspace=add_workspace(session))
    session.refresh(post)

    assert post.status is PostStatus.DRAFT
    assert post.body == ""
    assert post.scheduled_at is None
    assert post.created_at.tzinfo is not None
    assert post.updated_at == post.created_at


def test_fills_the_defaults_of_a_new_user(session: Session) -> None:
    user = add_user(session)
    session.refresh(user)

    assert user.locale == "fr-FR"
    assert user.timezone == "Europe/Paris"
    assert user.password_hash is None


def test_draws_the_id_of_a_row_inserted_in_sql(session: Session) -> None:
    row = session.execute(
        text("INSERT INTO workspaces (name) VALUES ('Maison Lumen') RETURNING id, created_at")
    ).one()

    assert isinstance(row.id, uuid.UUID)
    assert row.created_at is not None


def test_stores_a_status_as_its_value(session: Session) -> None:
    post = add_post(session, workspace=add_workspace(session))
    post.status = PostStatus.PENDING_REVIEW
    session.flush()

    stored = session.scalar(text("SELECT status FROM posts WHERE id = :id"), {"id": post.id})

    assert stored == "pending_review"


@pytest.mark.parametrize(
    ("column", "value"),
    [("status", "archived"), ("status", "DRAFT"), ("repeat_rule", "never"), ("body", None)],
)
def test_refuses_a_post_value_outside_the_domain(
    session: Session, column: str, value: str | None
) -> None:
    post = add_post(session, workspace=add_workspace(session))

    with pytest.raises(IntegrityError):
        session.execute(
            text(f"UPDATE posts SET {column} = :value WHERE id = :id"),  # noqa: S608 (a column of this file)
            {"value": value, "id": post.id},
        )


def test_refuses_an_unknown_network(session: Session) -> None:
    workspace = add_workspace(session)

    with pytest.raises(IntegrityError):
        session.execute(
            text(
                "INSERT INTO social_accounts (workspace_id, network, display_name, handle) "
                "VALUES (:workspace_id, 'mastodon', 'Maison Lumen', '@maisonlumen')"
            ),
            {"workspace_id": workspace.id},
        )


@pytest.mark.parametrize("email", ["Camille@maisonlumen.fr", "CAMILLE@MAISONLUMEN.FR"])
def test_refuses_an_email_with_capitals(session: Session, email: str) -> None:
    with pytest.raises(IntegrityError):
        add_user(session, email=email)


def test_refuses_two_users_with_the_same_email(session: Session) -> None:
    add_user(session)

    with pytest.raises(IntegrityError):
        add_user(session)


def test_refuses_a_second_membership_in_the_same_workspace(session: Session) -> None:
    workspace = add_workspace(session)
    user = add_user(session)
    session.add(Membership(workspace_id=workspace.id, user_id=user.id, role=Role.ADMIN))
    session.flush()

    session.add(Membership(workspace_id=workspace.id, user_id=user.id, role=Role.VIEWER))
    with pytest.raises(IntegrityError):
        session.flush()


def test_lets_a_user_join_several_workspaces(session: Session) -> None:
    user = add_user(session)
    for workspace in (add_workspace(session), add_workspace(session)):
        session.add(Membership(workspace_id=workspace.id, user_id=user.id, role=Role.EDITOR))

    session.flush()

    assert count_rows(session, Membership) == 2


def test_lets_thread_messages_swap_their_positions(session: Session) -> None:
    first, second = add_thread(
        session, post=add_post(session, workspace=add_workspace(session)), count=2
    )

    first.position, second.position = 2, 1
    session.flush()
    check_deferred_constraints(session)

    assert [first.position, second.position] == [2, 1]


def test_refuses_two_thread_messages_at_the_same_position(session: Session) -> None:
    first, second = add_thread(
        session, post=add_post(session, workspace=add_workspace(session)), count=2
    )

    second.position = first.position
    session.flush()
    with pytest.raises(IntegrityError):
        check_deferred_constraints(session)


@pytest.mark.parametrize("position", [0, -1])
def test_refuses_a_position_below_one(session: Session, position: int) -> None:
    post = add_post(session, workspace=add_workspace(session))
    session.add(
        ThreadItem(workspace_id=post.workspace_id, post_id=post.id, position=position, body="x")
    )

    with pytest.raises(IntegrityError):
        session.flush()


def test_refuses_a_post_of_a_missing_workspace(session: Session) -> None:
    session.add(Post(workspace_id=uuid.uuid4()))

    with pytest.raises(IntegrityError):
        session.flush()


def test_deletes_the_rows_of_a_deleted_workspace(session: Session) -> None:
    workspace = add_workspace(session)
    user = add_user(session)
    session.add(Membership(workspace_id=workspace.id, user_id=user.id, role=Role.ADMIN))
    account = SocialAccount(
        workspace_id=workspace.id,
        network=Network.LINKEDIN,
        display_name="Maison Lumen",
        handle="maison-lumen",
    )
    session.add(account)
    post = add_post(session, workspace=workspace, author=user)
    add_thread(session, post=post, count=2)
    session.add(
        PostTarget(workspace_id=workspace.id, post_id=post.id, social_account_id=account.id)
    )
    session.flush()

    session.execute(text("DELETE FROM workspaces WHERE id = :id"), {"id": workspace.id})
    session.expunge_all()

    remaining = [
        count_rows(session, model)
        for model in (Membership, SocialAccount, Post, ThreadItem, PostTarget)
    ]
    assert remaining == [0, 0, 0, 0, 0]
    assert count_rows(session, User) == 1


def test_keeps_the_posts_of_a_deleted_author(session: Session) -> None:
    workspace = add_workspace(session)
    user = add_user(session)
    post = add_post(session, workspace=workspace, author=user)

    session.execute(text("DELETE FROM users WHERE id = :id"), {"id": user.id})
    session.expire_all()

    assert session.get(Post, post.id) is not None
    assert post.author_id is None


def test_fills_the_defaults_of_a_target_and_an_account(session: Session) -> None:
    workspace = add_workspace(session)
    account = SocialAccount(
        workspace_id=workspace.id, network=Network.X, display_name="Maison Lumen", handle="@lumen"
    )
    session.add(account)
    post = add_post(session, workspace=workspace)
    target = PostTarget(workspace_id=workspace.id, post_id=post.id, social_account_id=account.id)
    session.add(target)
    session.flush()
    session.refresh(account)
    session.refresh(target)

    assert account.status is AccountStatus.CONNECTED
    assert account.settings == {}
    assert target.status is TargetStatus.PENDING
