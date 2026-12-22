"""Problems answered for the refusals of the use cases of the posts."""

from http import HTTPStatus

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

from fanal.api.problems import ProblemError, ValidationIssue, problem_response
from fanal.application.posts.errors import (
    BlankReviewCommentError,
    DecisionNotCancellableError,
    InvalidPeriodError,
    PastMoveDateError,
    PostChangedError,
    PostError,
    PostNotEditableError,
    PostNotFoundError,
    PostNotMovableError,
    PostNotPendingReviewError,
    PostNotReadyError,
    PostNotRetryableError,
    PostNotSchedulableError,
    PostNotSubmittableError,
    PostNotUnschedulableError,
    ReviewNotRequiredError,
    ReviewRequiredError,
    RoleNotAllowedError,
    UnknownAccountsError,
    UnknownMediaError,
)
from fanal.domain.networks import TEXT_LIMITS
from fanal.domain.posts import MoveRefusal
from fanal.domain.publishing import PublishingIssue, PublishingIssueCode

ACCOUNT_IDS_FIELD = "account_ids"
"""Field of the accounts in the body of `POST /posts` and `PATCH /posts/{post_id}`."""

BODY_FIELD = "body"
"""Field of the text of a post."""

SCHEDULED_AT_FIELD = "scheduled_at"
"""Field of the planned date of a post."""

THREAD_FIELD = "thread"
"""Field of the next messages of a thread, followed by the rank of a message from 0."""

MEDIA_IDS_FIELD = "media_ids"
"""Field of the media in the body of `POST /posts` and `PATCH /posts/{post_id}`."""

PERIOD_END_FIELD = "query.to"
"""Parameter of the end of the period of `GET /calendar`, named as the validation of the
requests names a parameter of the query."""

COMMENT_FIELD = "comment"
"""Field of the comment of a request of changes."""

MEDIA_FIELD = "media"
"""Field of the media of a post, followed by the rank of a media from 0."""

ISSUE_MESSAGES = {
    PublishingIssueCode.NO_TEXT: "The post has no text.",
    PublishingIssueCode.NO_ACCOUNT: "The post names no social account to go out on.",
    PublishingIssueCode.NO_DATE: "The post has no planned date.",
    PublishingIssueCode.PAST_DATE: "The planned date of the post is not ahead.",
    PublishingIssueCode.NO_ALT_TEXT: (
        "An image of the post has no description for the people who cannot see it."
    ),
}
"""Explanation of each issue but `too_long`, which names its network."""


def issue_field(issue: PublishingIssue) -> str:
    """Return the field of the post that an issue is about, such as `body` or `thread.0`."""
    match issue.code:
        case PublishingIssueCode.NO_ACCOUNT:
            return ACCOUNT_IDS_FIELD
        case PublishingIssueCode.NO_DATE | PublishingIssueCode.PAST_DATE:
            return SCHEDULED_AT_FIELD
        case PublishingIssueCode.NO_ALT_TEXT:
            return f"{MEDIA_FIELD}.{issue.media_index or 0}"
    index = issue.message_index or 0
    return BODY_FIELD if index == 0 else f"{THREAD_FIELD}.{index - 1}"


def issue_message(issue: PublishingIssue) -> str:
    """Return the explanation of an issue, for the developers."""
    if issue.network is None:
        return ISSUE_MESSAGES.get(issue.code, "The post cannot go out yet.")
    limit = TEXT_LIMITS[issue.network]
    return (
        f"The text is {issue.excess} characters longer than the {limit} that "
        f"{issue.network.value} allows."
    )


def validation_issue(issue: PublishingIssue) -> ValidationIssue:
    """Return an issue of a post that cannot go out, as an issue of a problem."""
    if issue.network is None:
        return ValidationIssue(
            field=issue_field(issue), code=issue.code.value, message=issue_message(issue)
        )
    return ValidationIssue(
        field=issue_field(issue),
        code=issue.code.value,
        message=issue_message(issue),
        network=issue.network,
        excess=issue.excess,
    )


MOVE_REFUSAL_ANSWERS: dict[MoveRefusal, tuple[HTTPStatus, str]] = {
    MoveRefusal.ROLE_NOT_ALLOWED: (HTTPStatus.FORBIDDEN, "role-not-allowed"),
    MoveRefusal.ADMIN_ONLY: (HTTPStatus.FORBIDDEN, "post-move-admin-only"),
    MoveRefusal.REVIEW_REQUIRED: (HTTPStatus.FORBIDDEN, "post-move-review-required"),
    MoveRefusal.PUBLISHED: (HTTPStatus.CONFLICT, "post-already-sent"),
    MoveRefusal.BEING_SENT: (HTTPStatus.CONFLICT, "post-already-sent"),
    MoveRefusal.FAILED: (HTTPStatus.CONFLICT, "post-move-failed-post"),
}
"""Status and code that answer each reason not to move a post."""


def problem_for(error: PostError) -> ProblemError:
    """Return the problem that answers a refusal of the posts."""
    match error:
        case PostNotFoundError():
            return ProblemError(
                status=HTTPStatus.NOT_FOUND,
                code="post-not-found",
                title="Post not found",
                detail=str(error),
            )
        case PostNotEditableError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-not-editable",
                title="Post no longer editable",
                detail=str(error),
            )
        case RoleNotAllowedError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="role-not-allowed",
                title="Role not allowed",
                detail=str(error),
            )
        case ReviewRequiredError():
            return ProblemError(
                status=HTTPStatus.FORBIDDEN,
                code="review-required",
                title="Review required",
                detail=str(error),
            )
        case ReviewNotRequiredError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="review-not-required",
                title="Review not required",
                detail=str(error),
            )
        case PostNotSubmittableError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-not-submittable",
                title="Post cannot be submitted",
                detail=str(error),
            )
        case PostNotPendingReviewError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-not-pending-review",
                title="Post waits for no review",
                detail=str(error),
            )
        case DecisionNotCancellableError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="decision-not-cancellable",
                title="Decision cannot be cancelled",
                detail=str(error),
            )
        case BlankReviewCommentError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(field=COMMENT_FIELD, code="blank_comment", message=str(error))
                ],
            )
        case PostNotSchedulableError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-not-schedulable",
                title="Post cannot be scheduled",
                detail=str(error),
            )
        case PostNotUnschedulableError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-not-unschedulable",
                title="Post cannot go back to the drafts",
                detail=str(error),
            )
        case PostNotRetryableError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-not-retryable",
                title="Post cannot be sent again",
                detail=str(error),
            )
        case PostNotMovableError():
            status, code = MOVE_REFUSAL_ANSWERS[error.refusal]
            return ProblemError(
                status=status, code=code, title="Post cannot be moved", detail=str(error)
            )
        case PostChangedError():
            return ProblemError(
                status=HTTPStatus.CONFLICT,
                code="post-changed",
                title="Post changed meanwhile",
                detail=str(error),
            )
        case PastMoveDateError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(
                        field=SCHEDULED_AT_FIELD,
                        code=PublishingIssueCode.PAST_DATE.value,
                        message=str(error),
                    )
                ],
            )
        case PostNotReadyError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="The post lacks what it needs to go out.",
                errors=[validation_issue(issue) for issue in error.issues],
            )
        case UnknownAccountsError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(
                        field=ACCOUNT_IDS_FIELD, code="unknown_account", message=str(error)
                    )
                ],
            )
        case UnknownMediaError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(field=MEDIA_IDS_FIELD, code="unknown_media", message=str(error))
                ],
            )
        case InvalidPeriodError():
            return ProblemError(
                status=HTTPStatus.UNPROCESSABLE_CONTENT,
                code="invalid-request",
                title="Invalid request",
                detail="Some values break the rules of the API.",
                errors=[
                    ValidationIssue(
                        field=PERIOD_END_FIELD, code=error.issue.value, message=str(error)
                    )
                ],
            )
    raise TypeError(f"No problem answers {type(error).__name__}.")


async def handle_post_error(_request: Request, error: Exception) -> JSONResponse:
    """Answer a refusal of the posts as a problem."""
    if not isinstance(error, PostError):
        raise error
    problem = problem_for(error)
    return problem_response(problem.problem, headers=problem.headers)


def install_post_error_handler(app: FastAPI) -> None:
    """Answer the refusals of the posts as problems."""
    app.add_exception_handler(PostError, handle_post_error)
