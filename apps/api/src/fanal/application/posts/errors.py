"""Refusals of the use cases of the posts, which the API turns into problem details."""

import uuid
from collections.abc import Collection

from fanal.domain.posts import PostStatus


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
