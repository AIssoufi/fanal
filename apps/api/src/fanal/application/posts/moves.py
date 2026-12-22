"""Whether a member may move a post to another date, as the operation checks it and as the web
app shows it."""

from datetime import datetime

from fanal.application.auth.ports import SessionIdentity
from fanal.application.posts.members import needs_review
from fanal.application.posts.ports import StoredPost, StoredTarget
from fanal.domain.posts import MoveRefusal, PostStatus, TargetStatus, move_refusal


def has_been_tried(*, target: StoredTarget, scheduled_at: datetime) -> bool:
    """Return whether the queue started to send a target since the post is planned for
    `scheduled_at`: it tried it, or published it from that date on. A target published before,
    by a post that failed elsewhere then went back to the drafts, does not count."""
    if target.status is TargetStatus.PUBLISHED:
        return target.published_at is not None and target.published_at >= scheduled_at
    return target.attempts > 0


def is_being_sent(*, post: StoredPost, now: datetime) -> bool:
    """Return whether a scheduled post reached its date, or the queue started to send it."""
    scheduled_at = post.scheduled_at
    if post.status is not PostStatus.SCHEDULED or scheduled_at is None:
        return False
    if scheduled_at <= now:
        return True
    return any(has_been_tried(target=target, scheduled_at=scheduled_at) for target in post.targets)


def find_move_refusal(
    *, member: SessionIdentity, post: StoredPost, now: datetime
) -> MoveRefusal | None:
    """Return why a member cannot move a post at `now`, or none when they can."""
    return move_refusal(
        status=post.status,
        role=member.role,
        needs_review=needs_review(member=member, post=post),
        is_being_sent=is_being_sent(post=post, now=now),
    )
