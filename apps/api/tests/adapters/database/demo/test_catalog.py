"""Tests of the content of the demo: what the ticket asks for, and posts that can happen."""

from collections import Counter
from datetime import time
from typing import Any

import pytest

from fanal.adapters.database.demo.catalog import (
    ACCOUNTS,
    DATE_PLACEHOLDER,
    MEMBERS,
    POSTS,
    REVIEWER,
    DemoPost,
    PostKind,
    Refusal,
    Slot,
)
from fanal.domain.demo import DEMO_VISITOR_EMAIL
from fanal.domain.posts import TITLE_MAX_LENGTH
from fanal.domain.social_accounts import AccountSettings, Network
from fanal.domain.workspaces import Role

X_CHARACTER_LIMIT = 280
"""Longest message on X, until the domain holds the limits of the networks (T10)."""

TYPEWRITER_APOSTROPHE = "'"
"""The mockups write the typographic apostrophe (’), never this one."""

SLOT = Slot(week=0, weekday=0, at=time(9, 0))
"""Slot of the posts made up by the tests."""


def texts_of(post: DemoPost) -> tuple[str, ...]:
    """Return the title and the messages of a post."""
    return (post.title, post.body, *post.thread)


def make_post(**changes: Any) -> DemoPost:
    """Return a planned post on Facebook, with some fields changed."""
    fields: dict[str, Any] = {
        "key": "test",
        "title": "Test",
        "body": "Texte",
        "author": "camille",
        "networks": (Network.FACEBOOK,),
        "kind": PostKind.PLANNED,
        "slot": SLOT,
    }
    return DemoPost(**(fields | changes))


def test_has_the_three_roles_of_the_ticket() -> None:
    team = [member for member in MEMBERS if member.email != DEMO_VISITOR_EMAIL]
    roles = {member.role: member for member in team}

    assert len(team) == len(roles) == len(Role)
    assert roles[Role.EDITOR].requires_review
    assert not roles[Role.ADMIN].requires_review
    assert not roles[Role.VIEWER].requires_review


def test_lets_the_shared_visitor_publish_without_a_review() -> None:
    visitors = [member for member in MEMBERS if member.email == DEMO_VISITOR_EMAIL]

    assert len(visitors) == 1
    assert visitors[0].name == "Visiteur Démo"
    assert visitors[0].role is Role.EDITOR
    assert not visitors[0].requires_review


def test_reviews_with_an_admin() -> None:
    reviewer = next(member for member in MEMBERS if member.key == REVIEWER)

    assert reviewer.role is Role.ADMIN


def test_gives_unique_lowercase_addresses() -> None:
    emails = [member.email for member in MEMBERS]

    assert all(email == email.lower() for email in emails)
    assert len(set(emails)) == len(emails)


def test_connects_one_account_per_network() -> None:
    assert Counter(account.network for account in ACCOUNTS) == Counter(set(Network))


def test_lets_only_tiktok_expire() -> None:
    expiring = [account.network for account in ACCOUNTS if account.expires_in is not None]

    assert expiring == [Network.TIKTOK]


def test_sets_only_the_facebook_page_as_the_account_settings_mockup() -> None:
    with_settings = {
        account.network: account.settings
        for account in ACCOUNTS
        if account.settings != AccountSettings()
    }

    assert with_settings == {
        Network.FACEBOOK: AccountSettings(
            slots=("09:30", "12:00", "18:00"),
            signature="Maison Lumen, atelier de luminaires · #maisonlumen",
            requires_review=True,
        )
    }


def test_holds_about_thirty_posts() -> None:
    assert len(POSTS) == 30


def test_gives_each_post_its_own_key() -> None:
    keys = [post.key for post in POSTS]

    assert len(set(keys)) == len(keys)


def test_has_every_kind_and_one_failure() -> None:
    kinds = Counter(post.kind for post in POSTS)

    assert set(kinds) == set(PostKind)
    assert kinds[PostKind.FAILED] == 1


def test_lets_only_writers_write() -> None:
    writers = {member.key for member in MEMBERS if member.role is not Role.VIEWER}

    assert {post.author for post in POSTS} <= writers


def test_targets_connected_accounts() -> None:
    connected = {account.network for account in ACCOUNTS}

    assert all(set(post.networks) <= connected for post in POSTS)


def test_fits_the_titles_in_their_column() -> None:
    assert all(0 < len(post.title) <= TITLE_MAX_LENGTH for post in POSTS)


def test_fits_the_messages_sent_to_x() -> None:
    on_x = [post for post in POSTS if Network.X in post.networks]

    assert all(
        len(message) <= X_CHARACTER_LIMIT for post in on_x for message in (post.body, *post.thread)
    )


def test_writes_typographic_apostrophes() -> None:
    assert not [text for post in POSTS for text in texts_of(post) if TYPEWRITER_APOSTROPHE in text]


def test_accepts_a_draft_without_a_slot_nor_an_account() -> None:
    draft = make_post(kind=PostKind.DRAFT, slot=None, networks=())

    assert draft.slot is None


@pytest.mark.parametrize("kind", [PostKind.SUBMITTED, PostKind.PLANNED, PostKind.FAILED])
def test_refuses_a_post_out_of_the_drafts_without_a_slot(kind: PostKind) -> None:
    refusals = (Refusal(network=Network.FACEBOOK, error="Refus"),)

    with pytest.raises(ValueError, match="needs a slot"):
        make_post(kind=kind, slot=None, refusals=refusals if kind is PostKind.FAILED else ())


def test_refuses_a_planned_post_without_an_account() -> None:
    with pytest.raises(ValueError, match="needs an account"):
        make_post(networks=())


def test_refuses_a_failed_post_that_no_network_refused() -> None:
    with pytest.raises(ValueError, match="needs a network that refused it"):
        make_post(kind=PostKind.FAILED)


@pytest.mark.parametrize("kind", [PostKind.DRAFT, PostKind.SUBMITTED, PostKind.PLANNED])
def test_refuses_a_refusal_of_a_post_that_did_not_fail(kind: PostKind) -> None:
    with pytest.raises(ValueError, match="Only a failed post is refused"):
        make_post(kind=kind, refusals=(Refusal(network=Network.FACEBOOK, error="Refus"),))


def test_refuses_a_refusal_by_an_account_the_post_does_not_target() -> None:
    with pytest.raises(ValueError, match="does not target"):
        make_post(kind=PostKind.FAILED, refusals=(Refusal(network=Network.X, error="Refus"),))


@pytest.mark.parametrize(
    "changes",
    [{"body": f"Le {DATE_PLACEHOLDER}"}, {"thread": (f"Rendez-vous {DATE_PLACEHOLDER}",)}],
)
def test_refuses_a_date_in_the_text_of_a_post_without_a_slot(changes: dict[str, Any]) -> None:
    with pytest.raises(ValueError, match="gives its date but has no slot"):
        make_post(kind=PostKind.DRAFT, slot=None, **changes)


@pytest.mark.parametrize("weekday", [-1, 7])
def test_refuses_a_weekday_out_of_the_week(weekday: int) -> None:
    with pytest.raises(ValueError, match="from 0 \\(Monday\\) to 6 \\(Sunday\\)"):
        Slot(week=0, weekday=weekday, at=time(9, 0))
