"""Refusals of the use cases of the social accounts, which the API turns into problem details."""


class AccountError(Exception):
    """A use case of the social accounts refused the request."""


class AccountRoleNotAllowedError(AccountError):
    """The role of the user in their workspace does not let them connect accounts."""

    def __init__(self) -> None:
        super().__init__("Only the admins of the workspace connect its social accounts.")


class AccountNotFoundError(AccountError):
    """The workspace has no social account of this id, whether it does not exist or belongs to
    another workspace: the error does not tell which."""

    def __init__(self) -> None:
        super().__init__("Your workspace has no social account of this id.")


class GrantRefusedError(Exception):
    """The network refused to give a token for a code."""
