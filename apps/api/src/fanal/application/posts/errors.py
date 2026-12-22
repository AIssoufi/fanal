"""Refusals of the use cases of the posts, which the API turns into problem details."""

import uuid
from collections.abc import Collection, Sequence
from datetime import timedelta
from enum import StrEnum

from fanal.domain.posts import MoveRefusal, PostStatus
from fanal.domain.publishing import PublishingIssue


class PostError(Exception):
    """A use case of the posts refused the request."""


class PostNotFoundError(PostError):
    """The workspace of the user has no post of this id, whether it never existed, was deleted
    or belongs to another workspace: the error does not tell which."""

    def __init__(self) -> None:
        super().__init__("Your workspace has no post of this id.")


class PostNotEditableError(PostError):
    """The status of the post no longer lets its team change or delete it."""

    def __init__(self, status: PostStatus) -> None:
        super().__init__(
            f"A {status.value} post cannot change: only the drafts and the posts sent back by a "
            "review can."
        )
        self.status = status


class RoleNotAllowedError(PostError):
    """The role of the user in their workspace does not let them change posts."""

    def __init__(self) -> None:
        super().__init__("Your role in the workspace lets you read the posts, not change them.")


class UnknownAccountsError(PostError):
    """Some accounts are not social accounts of the workspace of the user."""

    def __init__(self, account_ids: Collection[uuid.UUID]) -> None:
        listed = ", ".join(sorted(str(account_id) for account_id in account_ids))
        super().__init__(f"Your workspace has no social account of these ids: {listed}.")
        self.account_ids = frozenset(account_ids)


class UnknownMediaError(PostError):
    """Some media are not media of the library of the workspace of the user."""

    def __init__(self, media_ids: Collection[uuid.UUID]) -> None:
        listed = ", ".join(sorted(str(media_id) for media_id in media_ids))
        super().__init__(f"Your workspace has no media of these ids: {listed}.")
        self.media_ids = frozenset(media_ids)


class PostNotSchedulableError(PostError):
    """The status of the post does not let it be scheduled: only a draft can, a post sent back
    by a review going through a new review first."""

    def __init__(self, status: PostStatus) -> None:
        super().__init__(
            f"A {status.value} post cannot be scheduled or published: only a draft can."
        )
        self.status = status


class ReviewRequiredError(PostError):
    """The posts of the user go through a review: they submit a post instead of scheduling or
    publishing it."""

    def __init__(self) -> None:
        super().__init__("Your posts go through a review: submit the post instead.")


class ReviewNotRequiredError(PostError):
    """The posts of the user go out without a review: they schedule or publish a post instead of
    submitting it."""

    def __init__(self) -> None:
        super().__init__("Your posts need no review: schedule or publish the post instead.")


class PostNotSubmittableError(PostError):
    """The status of the post does not let it be submitted: only a draft or a post sent back by
    a review can."""

    def __init__(self, status: PostStatus) -> None:
        super().__init__(
            f"A {status.value} post cannot be submitted: only a draft or a post whose changes "
            "were asked can."
        )
        self.status = status


class PostNotPendingReviewError(PostError):
    """The post waits for no review: it was never submitted, or an admin decided already."""

    def __init__(self, status: PostStatus) -> None:
        super().__init__(f"A {status.value} post waits for no review.")
        self.status = status


class DecisionNotCancellableError(PostError):
    """The caller has no decision on the post to cancel: no admin decided, another admin took
    the last decision, or the post changed since, such as an approved post that reached its date."""

    def __init__(self) -> None:
        super().__init__(
            "Only the last decision of an admin, on a post unchanged since and not yet out, can "
            "be cancelled."
        )


class BlankReviewCommentError(PostError):
    """A request of changes tells the author nothing: its comment is blank."""

    def __init__(self) -> None:
        super().__init__("Tell the author what to change.")


class PostNotUnschedulableError(PostError):
    """The status of the post does not let it go back to the drafts: only a scheduled or a
    failed post can."""

    def __init__(self, status: PostStatus) -> None:
        super().__init__(
            f"A {status.value} post cannot go back to the drafts: only a scheduled or a failed "
            "post can."
        )
        self.status = status


class PostNotRetryableError(PostError):
    """The post cannot be sent again as it is: it has not failed, or no failed target is left,
    its accounts disconnected since."""

    def __init__(self, status: PostStatus, *, has_failed_targets: bool = True) -> None:
        reason = (
            f"A {status.value} post cannot be sent again: only a failed post can."
            if has_failed_targets
            else "The post has no failed account left to send it to again."
        )
        super().__init__(reason)
        self.status = status


class PostNotReadyError(PostError):
    """The post lacks what it needs to go out: a text, accounts, a date ahead, or texts that
    fit the limits of its networks."""

    def __init__(self, issues: Sequence[PublishingIssue]) -> None:
        super().__init__("The post cannot go out yet: " + ", ".join(issue.code for issue in issues))
        self.issues = tuple(issues)


MOVE_REFUSAL_MESSAGES = {
    MoveRefusal.ROLE_NOT_ALLOWED: "Your role in the workspace does not let you move posts.",
    MoveRefusal.ADMIN_ONLY: "The post waits for a review: only an admin can move it.",
    MoveRefusal.REVIEW_REQUIRED: (
        "The approval of the post covers its date: send it back to the drafts to change the "
        "date, then submit it again."
    ),
    MoveRefusal.PUBLISHED: "The post is already published.",
    MoveRefusal.BEING_SENT: "The post is being sent.",
    MoveRefusal.FAILED: "The post failed: send it again, or send it back to the drafts.",
}
"""Explanation of each reason not to move a post, for the developers."""


class PostNotMovableError(PostError):
    """The user cannot move the post to another date: their role, its review or its status
    forbids it."""

    def __init__(self, refusal: MoveRefusal) -> None:
        super().__init__(MOVE_REFUSAL_MESSAGES[refusal])
        self.refusal = refusal


class PostChangedError(PostError):
    """The post no longer has the date that the user saw: someone moved it meanwhile."""

    def __init__(self) -> None:
        super().__init__("The date of the post changed since you read it: read it again.")


class PastMoveDateError(PostError):
    """The new date of the post is not ahead."""

    def __init__(self) -> None:
        super().__init__("The new date of the post is not ahead.")


class PeriodIssue(StrEnum):
    """Why a period of the calendar is refused."""

    ORDER = "period_order"
    """Its end does not come after its start."""
    TOO_LONG = "period_too_long"
    """It lasts longer than a calendar shows."""


class InvalidPeriodError(PostError):
    """The period asked for the calendar ends before it starts, or lasts too long."""

    def __init__(self, issue: PeriodIssue, *, max_span: timedelta) -> None:
        messages = {
            PeriodIssue.ORDER: "The end of the period must come after its start.",
            PeriodIssue.TOO_LONG: (
                f"The period may last {max_span.days} days at most, as a calendar shows."
            ),
        }
        super().__init__(messages[issue])
        self.issue = issue
