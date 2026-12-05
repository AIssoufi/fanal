"""Whether the decision of a review may still be cancelled, by whom."""

from datetime import datetime

from fanal.application.auth.ports import SessionIdentity
from fanal.application.posts.ports import StoredPost, StoredReview
from fanal.domain.posts import can_cancel_decision
from fanal.domain.workspaces import can_review_posts


def is_decision_cancellable(
    *,
    member: SessionIdentity,
    review: StoredReview | None,
    post: StoredPost,
    now: datetime,
) -> bool:
    """Return whether a member may cancel the last decision on a post: they took it, as an admin,
    and the post stays as the decision left it (`can_cancel_decision` of the domain).

    Args:
        member: The member who would cancel it, with their role.
        review: The last decision on the post, none when no admin decided.
        post: The post as it is now.
        now: Time of the cancellation.
    """
    if not can_review_posts(member.role):
        return False
    is_their_decision = review is not None and review.reviewer_id == member.user_id
    if review is None or not is_their_decision:
        return False
    return can_cancel_decision(
        decision=review.decision,
        decided_at=review.decided_at,
        status=post.status,
        changed_at=post.updated_at,
        scheduled_at=post.scheduled_at,
        now=now,
    )
