"""Tests of what a post needs before it goes out."""

from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import pytest

from fanal.domain.media import MediaKind
from fanal.domain.networks import TEXT_LIMITS
from fanal.domain.publishing import (
    PublishingIssue,
    PublishingIssueCode,
    alt_text_issues,
    content_issues,
    date_issue,
)
from fanal.domain.social_accounts import Network

NOW = datetime(2026, 12, 3, 8, tzinfo=UTC)
"""Time of the checks: 3 December 2026, 8:00 UTC."""

TEXT = "Nos suspensions arrivent jeudi en boutique."
"""Text that fits every network."""


@dataclass(frozen=True)
class Media:
    """Media of a post, as the rule of the descriptions reads it."""

    kind: MediaKind = MediaKind.IMAGE
    alt_text: str | None = None


def too_long_for(network: Network, *, by: int = 1) -> str:
    """Return a text longer than the limit of a network by `by` characters."""
    return "a" * (TEXT_LIMITS[network] + by)


def test_a_text_on_one_account_may_go_out() -> None:
    assert content_issues(messages=[TEXT], networks=[Network.X]) == []


@pytest.mark.parametrize("messages", [[], [""], ["   "], ["\n\t"], ["", "Étape 2"]])
def test_a_post_needs_a_text(messages: list[str]) -> None:
    issues = content_issues(messages=messages, networks=[Network.LINKEDIN])

    assert issues == [PublishingIssue(code=PublishingIssueCode.NO_TEXT, message_index=0)]


def test_a_post_needs_an_account() -> None:
    assert content_issues(messages=[TEXT], networks=[]) == [
        PublishingIssue(code=PublishingIssueCode.NO_ACCOUNT)
    ]


def test_an_empty_post_lacks_both_its_text_and_its_accounts() -> None:
    codes = [issue.code for issue in content_issues(messages=[""], networks=())]

    assert codes == [PublishingIssueCode.NO_TEXT, PublishingIssueCode.NO_ACCOUNT]


def test_tells_each_network_whose_limit_the_text_breaks_in_their_order() -> None:
    text = too_long_for(Network.LINKEDIN, by=10)

    issues = content_issues(
        messages=[text], networks=[Network.X, Network.FACEBOOK, Network.LINKEDIN, Network.X]
    )

    assert issues == [
        PublishingIssue(
            code=PublishingIssueCode.TOO_LONG,
            message_index=0,
            network=Network.LINKEDIN,
            excess=10,
        ),
        PublishingIssue(
            code=PublishingIssueCode.TOO_LONG,
            message_index=0,
            network=Network.X,
            excess=len(text) - TEXT_LIMITS[Network.X],
        ),
    ]


def test_checks_each_message_of_a_thread() -> None:
    issues = content_issues(
        messages=[TEXT, "Étape 2", too_long_for(Network.X, by=4)], networks=[Network.X]
    )

    assert issues == [
        PublishingIssue(
            code=PublishingIssueCode.TOO_LONG, message_index=2, network=Network.X, excess=4
        )
    ]


SIGNATURE = "Maison Lumen"
"""Signature of an account: 12 characters, 14 with the blank line before it."""

SIGNED_LENGTH = len(SIGNATURE) + 2
"""Characters that the signature adds to a text, the blank line included."""


def test_counts_the_signature_of_an_account_in_the_limit_of_its_network() -> None:
    text = "a" * (TEXT_LIMITS[Network.X] - SIGNED_LENGTH + 1)

    issues = content_issues(
        messages=[text],
        networks=[Network.LINKEDIN, Network.X],
        signatures={Network.LINKEDIN: [SIGNATURE], Network.X: [SIGNATURE]},
    )

    assert issues == [
        PublishingIssue(
            code=PublishingIssueCode.TOO_LONG, message_index=0, network=Network.X, excess=1
        )
    ]


def test_a_signed_text_at_the_limit_of_its_network_may_go_out() -> None:
    text = "a" * (TEXT_LIMITS[Network.X] - SIGNED_LENGTH)

    assert (
        content_issues(messages=[text], networks=[Network.X], signatures={Network.X: [SIGNATURE]})
        == []
    )


def test_checks_the_text_with_the_longest_signature_of_a_network() -> None:
    text = "a" * (TEXT_LIMITS[Network.X] - SIGNED_LENGTH)

    issues = content_issues(
        messages=[text],
        networks=[Network.X, Network.X],
        signatures={Network.X: ["", f"{SIGNATURE}!!!", SIGNATURE]},
    )

    assert issues == [
        PublishingIssue(
            code=PublishingIssueCode.TOO_LONG, message_index=0, network=Network.X, excess=3
        )
    ]


def test_signs_neither_the_next_messages_of_a_thread_nor_another_network() -> None:
    at_limit = "a" * TEXT_LIMITS[Network.X]

    issues = content_issues(
        messages=[TEXT, at_limit],
        networks=[Network.X],
        signatures={Network.FACEBOOK: [SIGNATURE * 10_000], Network.X: [SIGNATURE]},
    )

    assert issues == []


def test_an_unsigned_text_at_the_limit_may_go_out_with_a_blank_signature() -> None:
    text = "a" * TEXT_LIMITS[Network.X]

    assert (
        content_issues(messages=[text], networks=[Network.X], signatures={Network.X: ["  "]}) == []
    )


@pytest.mark.parametrize("network", list(Network))
def test_a_text_at_the_limit_of_its_network_may_go_out(network: Network) -> None:
    text = "a" * TEXT_LIMITS[network]

    assert content_issues(messages=[text], networks=[network]) == []


def test_scheduling_needs_a_date() -> None:
    assert date_issue(scheduled_at=None, now=NOW) == PublishingIssue(
        code=PublishingIssueCode.NO_DATE
    )


@pytest.mark.parametrize(
    "scheduled_at", [NOW, NOW - timedelta(microseconds=1), NOW - timedelta(days=400)]
)
def test_scheduling_needs_a_date_ahead(scheduled_at: datetime) -> None:
    assert date_issue(scheduled_at=scheduled_at, now=NOW) == PublishingIssue(
        code=PublishingIssueCode.PAST_DATE
    )


@pytest.mark.parametrize(
    "scheduled_at", [NOW + timedelta(microseconds=1), NOW + timedelta(days=365)]
)
def test_a_date_ahead_may_be_scheduled(scheduled_at: datetime) -> None:
    assert date_issue(scheduled_at=scheduled_at, now=NOW) is None


def test_a_post_without_media_needs_no_description() -> None:
    assert alt_text_issues([]) == []


def test_a_described_image_may_go_out() -> None:
    assert alt_text_issues([Media(alt_text="Suspension ambrée allumée")]) == []


@pytest.mark.parametrize("alt_text", [None, "", "   "])
def test_an_image_needs_a_description(alt_text: str | None) -> None:
    assert alt_text_issues([Media(alt_text=alt_text)]) == [
        PublishingIssue(code=PublishingIssueCode.NO_ALT_TEXT, media_index=0)
    ]


def test_a_video_needs_no_description() -> None:
    assert alt_text_issues([Media(kind=MediaKind.VIDEO)]) == []


def test_tells_each_image_without_description_in_the_order_of_the_media() -> None:
    media = [
        Media(alt_text="Le four"),
        Media(),
        Media(kind=MediaKind.VIDEO),
        Media(alt_text=" "),
    ]

    assert [issue.media_index for issue in alt_text_issues(media)] == [1, 3]
