"""What a post needs before it goes out: a text, accounts, a date ahead, and texts that fit the
limits of its networks."""

from collections.abc import Collection, Sequence
from dataclasses import dataclass
from datetime import datetime
from enum import StrEnum

from fanal.domain.networks import excess_characters
from fanal.domain.social_accounts import Network

NETWORK_ORDER = {network: index for index, network in enumerate(Network)}
"""Rank of each network in the order of the design system, which the issues follow."""


class PublishingIssueCode(StrEnum):
    """Why a post cannot go out yet."""

    NO_TEXT = "no_text"
    """Its text is empty or blank."""
    NO_ACCOUNT = "no_account"
    """It names no social account to go out on."""
    NO_DATE = "no_date"
    """It has no planned date, which scheduling needs."""
    PAST_DATE = "past_date"
    """Its planned date is not ahead of now."""
    TOO_LONG = "too_long"
    """One of its messages is longer than a network of its accounts allows."""


@dataclass(frozen=True)
class PublishingIssue:
    """One reason why a post cannot go out yet."""

    code: PublishingIssueCode
    message_index: int | None = None
    """Message of the issue: 0 for the text of the post, 1 for the first next message of its
    thread, and so on; none for an issue of the whole post."""
    network: Network | None = None
    """Network whose limit a message breaks."""
    excess: int = 0
    """Characters beyond the limit of the network."""


def content_issues(
    *, messages: Sequence[str], networks: Collection[Network]
) -> list[PublishingIssue]:
    """Return what the messages and the networks of a post lack before it goes out.

    Args:
        messages: The text of the post, then the next messages of its thread.
        networks: Networks of the accounts of the post; one counts once.

    Returns:
        A missing text, missing accounts, then each message too long for a network, message by
        message, in the order of the networks; empty when the post may go out.
    """
    issues: list[PublishingIssue] = []
    has_text = bool(messages) and messages[0].strip() != ""
    if not has_text:
        issues.append(PublishingIssue(code=PublishingIssueCode.NO_TEXT, message_index=0))
    if not networks:
        issues.append(PublishingIssue(code=PublishingIssueCode.NO_ACCOUNT))
    ordered_networks = sorted(set(networks), key=NETWORK_ORDER.__getitem__)
    for index, text in enumerate(messages):
        for network in ordered_networks:
            excess = excess_characters(text=text, network=network)
            if excess > 0:
                issues.append(
                    PublishingIssue(
                        code=PublishingIssueCode.TOO_LONG,
                        message_index=index,
                        network=network,
                        excess=excess,
                    )
                )
    return issues


def date_issue(*, scheduled_at: datetime | None, now: datetime) -> PublishingIssue | None:
    """Return what the planned date of a post lacks before it is scheduled.

    Returns:
        `NO_DATE` without a date, `PAST_DATE` for a date that is not ahead of `now`, and none
        for a date ahead.
    """
    if scheduled_at is None:
        return PublishingIssue(code=PublishingIssueCode.NO_DATE)
    if scheduled_at <= now:
        return PublishingIssue(code=PublishingIssueCode.PAST_DATE)
    return None
