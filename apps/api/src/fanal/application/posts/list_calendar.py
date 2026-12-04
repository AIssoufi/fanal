"""Listing the posts of the workspace of the signed-in user planned in a period, for the
calendar."""

from datetime import timedelta

from fanal.application.auth.ports import AccessClaims
from fanal.application.posts.errors import InvalidPeriodError, PeriodIssue
from fanal.application.posts.members import find_member
from fanal.application.posts.ports import Period, PostFilters, PostServices, StoredPost
from fanal.domain.posts import PostSort
from fanal.domain.social_accounts import Network

CALENDAR_MAX_SPAN = timedelta(days=62)
"""Longest period that one request reads: two months, more than the six weeks of a month."""


def check_period(period: Period) -> None:
    """Refuse a period that ends before it starts, or lasts longer than a calendar shows.

    Raises:
        InvalidPeriodError: When the period breaks one of these rules.
    """
    if period.end <= period.start:
        raise InvalidPeriodError(PeriodIssue.ORDER, max_span=CALENDAR_MAX_SPAN)
    if period.end - period.start > CALENDAR_MAX_SPAN:
        raise InvalidPeriodError(PeriodIssue.TOO_LONG, max_span=CALENDAR_MAX_SPAN)


async def list_calendar(
    *,
    caller: AccessClaims,
    period: Period,
    networks: frozenset[Network],
    services: PostServices,
) -> list[StoredPost]:
    """Return the posts of the workspace of the caller planned in the period, whatever their
    status, the earliest first: those that go out on one of the networks, or all of them when
    none is given. A post without a date is never listed.

    Every member reads the calendar of their workspace, viewers included, and never another's.

    Raises:
        InvalidPeriodError: When the period ends before it starts, or lasts more than 62 days.
        InvalidAccessTokenError: When the account of the token no longer exists.
        NoWorkspaceError: When the caller belongs to no workspace.
    """
    check_period(period)
    member = await find_member(caller=caller, services=services)
    filters = PostFilters(networks=networks, scheduled_within=period, sort=PostSort.SCHEDULED)
    return await services.posts.search(workspace_id=member.workspace_id, filters=filters)
